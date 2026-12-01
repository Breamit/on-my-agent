from sqlalchemy import func, select , delete
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.context import context
from app.common.errors import AppError
from app.common.response import PageResult
from app.models.prompt import Prompt
from app.schemas.prompt import PromptCreateDTO, PromptVO , PromptModifyDTO
from app.services import user_service


async def list(db: AsyncSession , page: int , page_size: int , keyword: str) -> PageResult[PromptVO]:
    lis = await db.scalars(
        select(Prompt).where(
            Prompt.name.like(f"%{keyword}%")
        ).order_by(Prompt.created_at)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    cnt = await db.scalar(
        select(func.count()).select_from(Prompt).where(Prompt.name.like(f"%{keyword}%"))
    )


    return PageResult(
        total=cnt,
        items=lis,
        page=page,
        page_size=page_size
    )


async def create_prompt(db: AsyncSession, dto: PromptCreateDTO) -> PromptVO:
    """新增提示词：由自增主键分配 id，提交后回填 → 转 VO。"""
    if not await user_service.is_admin(db, context.data.get("user_id")):
        raise AppError(1003, "无权限")
    user_id = context.data.get("user_id")
    if not user_id:
        raise AppError(1002, "用户未登录")

    prompt = Prompt(
        user_id=user_id,
        name=dto.name,
        prompt=dto.prompt,
    )
    db.add(prompt)
    await db.commit()
    await db.refresh(prompt)

    return PromptVO.model_validate(prompt)

async def modify_prompt(db: AsyncSession , dto: PromptModifyDTO) -> PromptVO:
    if not await user_service.is_admin(db, context.data.get("user_id")):
        raise AppError(1003, "无权限")
    
    prompt = await db.get(Prompt , dto.id)

    if prompt is None or prompt.deleted_at is not None:
        raise AppError(2001 , "提示词不存在")

    if dto.name is not None:
        prompt.name = dto.name
    if dto.prompt is not None:
        prompt.prompt = dto.prompt

    await db.commit()
    await db.refresh(prompt)
    return PromptVO.model_validate(prompt)


async def delete_prompt(db: AsyncSession , id : int) ->None:
    if not await user_service.is_admin(db, context.data.get("user_id")):
        raise AppError(1003, "无权限")
    await db.execute(
        delete(Prompt).where(Prompt.id == id)
    )

    await db.commit()

# 给其他的service调用
async def select_prompt_by_id(db: AsyncSession , id: int) -> Prompt:
    return await db.scalar(
        select(Prompt).where(Prompt.id == id)
    )