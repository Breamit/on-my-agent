from sqlalchemy import func, select , update
from sqlalchemy.ext.asyncio import AsyncSession
import uuid
from app.common.context import context
from app.common.errors import AppError
from app.common.response import PageResult
from app.schemas.session import SessionCreateDTO , SessionModifyDTO , SessionTitleVO , SessionVO
from app.models.session import Session
from app.services import prompt_service , model_service
from datetime import datetime , timezone

async def create_session(db: AsyncSession , dto: SessionCreateDTO) -> SessionVO:
    # 先把对应的模型信息和系统提示词信息查出来
    prompt = await prompt_service.select_prompt_by_id(db , dto.system_prompt)
    model_conf = await model_service.select_model_confg_by_id(db , dto.model_config_id)
    if prompt is None or model_conf is None:
        raise AppError(3001 , "非法信息")
    
    if context.data["user_id"] is None:
        raise AppError(2001 , "用户未登录")
    
    # 组装视图对象和实体对象
    vo = SessionVO(
        id = str(uuid.uuid4()) , 
        title = dto.title or "新对话",
        model_config_id = model_conf.id,
        system_prompt = prompt.id,
        input_token_used = 0, # 都没对话，肯定是0
        output_token_used= 0,
        is_pinned = False , 
        last_conversation_at = None , 
        created_at = datetime.now(timezone.utc) , 
        updated_at = datetime.now(timezone.utc) 
    )


    entity = Session(
        id = vo.id , 
        title = vo.title , 
        user_id = context.data["user_id"] , 
        model_config_id = vo.model_config_id , 
        system_prompt = vo.system_prompt ,
        input_token_used = vo.input_token_used , 
        output_token_used = vo.output_token_used,
        is_pinned = vo.is_pinned, 
        last_conversation_at = vo.last_conversation_at , 
        created_at = vo.created_at , 
        updated_at = vo.updated_at,
        deleted_at = None
    )

    # 向数据库插入数据
    db.add(entity)
    await db.commit()

    # 返回视图对象
    return vo

async def get_session_title(db: AsyncSession , session_id: str) -> SessionTitleVO:
    uid = context.data["user_id"]   
    if uid is None:
        raise AppError(1001,"用户未登录")
    
    res = await db.scalar(
        select(Session).where(
            Session.user_id == uid , 
            Session.id == session_id
        )
    )

    if res is None:
        raise AppError(2001 , "未知会话")

    return SessionTitleVO(
        id = res.id ,
        title = res.title
    )

async def list_sessions(db: AsyncSession , page: int , page_size: int , keyword: str) -> PageResult[SessionVO]:
    uid = context.data["user_id"]
    if uid is None:
        raise AppError(1001 , "用户未登录")

    cond = [
        Session.user_id == uid,
        Session.deleted_at.is_(None),
        Session.title.like(f"%{keyword}%")
    ]

    cnt = await db.scalar(
        select(func.count()).select_from(Session).where(*cond)
    )

    # 新会话 last_conversation_at 为空，用 created_at 兜底，避免排到列表最后
    lis = await db.scalars(
        select(Session).where(*cond)
        .order_by(
            Session.is_pinned.desc(),
            func.coalesce(Session.last_conversation_at, Session.created_at).desc()
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    return PageResult(
        total=cnt,
        items=[
            SessionVO(
                id = item.id,
                title = item.title,
                model_config_id = item.model_config_id,
                system_prompt = item.system_prompt,
                input_token_used = item.input_token_used,
                output_token_used = item.output_token_used,
                is_pinned = item.is_pinned,
                last_conversation_at = item.last_conversation_at,
                created_at = item.created_at,
                updated_at = item.updated_at
            )
            for item in lis
        ],
        page=page,
        page_size=page_size
    )

async def get_session_detail(db: AsyncSession , session_id: str) -> SessionVO:
    uid = context.data["user_id"]
    if uid is None:
        raise AppError(1001 , "用户未登录")

    res = await db.scalar(
        select(Session).where(
            Session.user_id == uid ,
            Session.id == session_id ,
            Session.deleted_at.is_(None)
        )
    )
    if res is None:
        raise AppError(2001 , "未知会话")

    return SessionVO(
        id = res.id ,
        title = res.title ,
        model_config_id = res.model_config_id ,
        system_prompt = res.system_prompt ,
        input_token_used = res.input_token_used ,
        output_token_used = res.output_token_used ,
        is_pinned = res.is_pinned ,
        last_conversation_at = res.last_conversation_at ,
        created_at = res.created_at ,
        updated_at = res.updated_at
    )

async def modify_session(db: AsyncSession , dto: SessionModifyDTO) -> SessionVO:
    uid = context.data["user_id"]
    if uid is None:
        raise AppError(1001 , "用户未登录")

    res = await db.scalar(
        select(Session).where(
            Session.user_id == uid ,
            Session.id == dto.id ,
            Session.deleted_at.is_(None)
        )
    )
    if res is None:
        raise AppError(2001 , "未知会话")

    # 切换模型配置时校验归属和启用状态
    if dto.model_config_id is not None:
        model_conf = await model_service.select_model_confg_by_id(db , dto.model_config_id)
        if model_conf is None:
            raise AppError(1001 , "模型配置不存在")
        if not model_conf.is_active:
            raise AppError(1001 , "模型配置已停用")
        res.model_config_id = dto.model_config_id

    # 切换提示词时校验存在
    if dto.system_prompt is not None:
        prompt = await prompt_service.select_prompt_by_id(db , dto.system_prompt)
        if prompt is None:
            raise AppError(1001 , "提示词不存在")
        res.system_prompt = dto.system_prompt

    if dto.title is not None:
        res.title = dto.title
    if dto.is_pinned is not None:
        res.is_pinned = dto.is_pinned

    await db.commit()
    await db.refresh(res)

    return SessionVO(
        id = res.id ,
        title = res.title ,
        model_config_id = res.model_config_id ,
        system_prompt = res.system_prompt ,
        input_token_used = res.input_token_used ,
        output_token_used = res.output_token_used ,
        is_pinned = res.is_pinned ,
        last_conversation_at = res.last_conversation_at ,
        created_at = res.created_at ,
        updated_at = res.updated_at
    )

async def delete_session(db: AsyncSession , session_id: str) -> None:
    uid = context.data["user_id"]
    if uid is None:
        raise AppError(1001 , "用户未登录")

    # 软删除，写 deleted_at 供增量同步下发墓碑
    res = await db.execute(
        update(Session)
        .where(
            Session.user_id == uid ,
            Session.id == session_id ,
            Session.deleted_at.is_(None)
        )
        .values(deleted_at=func.now())
    )
    if res.rowcount == 0:
        raise AppError(2001 , "未知会话")

    await db.commit()






