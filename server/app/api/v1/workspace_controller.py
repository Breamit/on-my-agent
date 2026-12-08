"""创建用户接口：收 DTO → 调 Service → 返 VO。"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.response import Result , PageResult
from app.utils.db import get_db
from app.utils.logger import get_logger
from app.common.context import context
from app.schemas.workspace import WorkspaceDeleteDTO , WorkspaceEntryVO , WorkspaceListVO , WorkspacePathDTO ,WorkspacePreviewVO , WorkspaceRawDTO
from app.services import workspace_service

router = APIRouter(prefix="/workspace", tags=["workspace"])
log = get_logger(__name__)

@router.post("/list" , response_model=Result[WorkspaceListVO] , summary="获取单层目录列表")
async def list(
    dto: WorkspacePathDTO , 
):
    log.info("获取文件夹列表 path%s" , dto.path)
    return Result.ok(await workspace_service.list( dto))


@router.post("/mkdir" , response_model=Result[WorkspaceEntryVO] , summary="创建目录")
async def mkdir():
    pass