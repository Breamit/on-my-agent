"""模型配置业务：业务判断 + 事务，数据访问交给 Repository。"""

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.context import context
from app.common.errors import AppError
from app.models.model import Model
from app.repositories import model_repo
from app.schemas.model import ModelCreateDTO, ModelVO , ModelModifyDTO
from app.utils.crypto import decrypt_api_key, encrypt_api_key
from app.utils.logger import mask_secret


def _to_vo(model: Model, api_key: str) -> ModelVO:
    """实体转 VO：API KEY 只输出掩码，明文不出 Service。"""
    return ModelVO(
        id=model.id,
        display_name=model.display_name,
        provider=model.provider,
        model_name=model.model_name,
        base_url=model.base_url,
        context_window=model.context_window,
        max_output_tokens=model.max_output_tokens,
        masked_key=mask_secret(api_key),
        is_default=model.is_default,
        is_active=model.is_active,
        created_at=model.created_at,
        updated_at=model.updated_at,
    )

async def new_model_config(db: AsyncSession, dto: ModelCreateDTO) -> ModelVO:
    """新增模型配置：加密 API KEY → 处理默认模型 → 入库 → 转 VO。"""
    user_id = context.data.get("user_id")
    if not user_id:
        raise AppError(1002, "未登录")

    ciphertext, nonce, salt = encrypt_api_key(dto.api_key)

    model = Model(
        id=str(uuid.uuid4()),
        user_id=user_id,
        display_name=dto.display_name,
        provider=dto.provider,
        model_name=dto.model_name,
        base_url=dto.base_url,
        context_window=dto.context_window,
        max_output_tokens=dto.max_output_tokens,
        api_key_ciphertext=ciphertext,
        api_key_nonce=nonce,
        api_key_salt=salt,
        is_default=dto.is_default,
        is_active=dto.is_active,
    )

    if dto.is_default:
        await model_repo.clear_default(db, user_id)

    await model_repo.add(db, model)
    await db.commit()
    await db.refresh(model)

    return _to_vo(model, dto.api_key)

async def delete_by_id(db: AsyncSession , id: str) -> str:
    if not await model_repo.delete_by_id(db , id , context.data["user_id"]):
        raise AppError(2001 , "删除失败")
    else :
        await db.commit()
        return "删除成功"
    
async def modify(db: AsyncSession , dto: ModelModifyDTO) -> ModelVO:
    uid = context.data["user_id"]
    if not uid:
        raise AppError(1002 , "未登录")
    model = await model_repo.get_by_id(db , dto.id , uid)
    if model is None:
        raise AppError("模型配置不存在")
    if dto.api_key is not None:
        c , n , s = encrypt_api_key(dto.api_key)
        model.api_key_ciphertext = c
        model.api_key_nonce = n
        model.api_key_salt = s

    
    if dto.is_default is True:
        await model_repo.clear_default(db , uid)

    data = dto.model_dump(
        exclude_unset=True , exclude={"id" , "api_key"}
    )

    for field , value in data.items():
        setattr(model , field , value)

    await db.commit()
    await db.refresh(model)

    api_key = dto.api_key or decrypt_api_key(
        model.api_key_ciphertext , model.api_key_nonce , model.api_key_salt
    )

    return _to_vo(model , api_key)


async def list_model_configs(
    db: AsyncSession, only_active: bool = True
) -> list[ModelVO]:
    """查询当前用户的模型配置列表，API KEY 解密后只输出掩码。"""
    user_id = context.data.get("user_id")
    if not user_id:
        raise AppError(1002, "未登录")

    models = await model_repo.select_by_user_id(db, user_id, only_active)
    return [
        _to_vo(
            model,
            decrypt_api_key(
                model.api_key_ciphertext,
                model.api_key_nonce,
                model.api_key_salt,
            ),
        )
        for model in models
    ]

# 给其他的service调用
async def select_model_confg_by_id(db: AsyncSession , id: str) -> Model:
    if id is None:
        raise AppError(3001 , "ID未知")
    return await model_repo.get_by_id(db , id , context.data["user_id"])
