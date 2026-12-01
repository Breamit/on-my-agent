from fastapi import APIRouter, Depends , Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.context import context
from app.common.response import Result , PageResult
from app.utils.db import get_db
from app.utils.logger import get_logger
from app.schemas.session import SessionCreateDTO , SessionModifyDTO , SessionTitleVO , SessionVO
from app.services import session_service


router = APIRouter(prefix="/session", tags=["session"])
log = get_logger(__name__)


@router.post("/new" , response_model=Result[SessionVO] , summary="新建会话")
async def create_session(
    dto: SessionCreateDTO , 
    db: AsyncSession = Depends(get_db)
):
    log.info("新建会话：%s" , dto)
    return Result.ok(await session_service.create_session(db , dto))

@router.get("/title" , response_model=Result[SessionTitleVO] , summary="获取会话的标题，需要第一轮会话结束之后获取，需要前端自动调用")
async def get_session_title(
    session_id: str = Query(... , alias="session_id"),
    db: AsyncSession = Depends(get_db)
):
    log.info("获取会话的标题")
    return Result.ok(await session_service.get_session_title(db , session_id))



@router.get("/list" , response_model=Result[PageResult[SessionVO]] , summary="查询会话列表")
async def list_sessions(
    page: int = Query(1 , alias="page"),
    page_size: int = Query(20 , alias="page_size"),
    keyword: str = Query("" , alias="keyword"),
    db: AsyncSession = Depends(get_db)
):
    log.info("获取会话列表")
    return Result.ok(await session_service.list_sessions(db , page , page_size , keyword))

@router.get("/detail" , response_model=Result[SessionVO] , summary="获取会话详情")
async def get_session_detail(
    session_id: str = Query(... , alias="session_id"),
    db: AsyncSession = Depends(get_db)
):
    log.info("获取会话详情：%s" , session_id)
    return Result.ok(await session_service.get_session_detail(db , session_id))

@router.put("/modify" , response_model=Result[SessionVO] , summary="修改会话")
async def modify_session(
    dto: SessionModifyDTO,
    db: AsyncSession = Depends(get_db)
):
    log.info("修改会话：%s" , dto)
    return Result.ok(await session_service.modify_session(db , dto))

@router.delete("/delete" , summary="删除会话")
async def delete_session(
    session_id: str = Query(... , alias="session_id"),
    db: AsyncSession = Depends(get_db)
):
    log.info("删除会话：%s" , session_id)
    return Result.ok(await session_service.delete_session(db , session_id))


