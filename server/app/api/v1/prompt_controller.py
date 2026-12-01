from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.response import Result , PageResult
from app.schemas.prompt import PromptCreateDTO , PromptModifyDTO , PromptVO
from app.services import prompt_service
from app.utils.db import get_db
from app.utils.logger import get_logger


router = APIRouter(prefix="/prompt", tags=["prompt"])
log = get_logger(__name__)

@router.get("/list" , response_model=PageResult[Result[PromptVO]] , summary="查询提示词列表")
async def list_prompt(
    db: AsyncSession = Depends(get_db)
):
    log.info("获取提示词列表")
    return Result.ok(await prompt_service.list(db))

@router.post("/new")
async def create_prompt():
    pass

@router.put("/modify")
async def modify_prompt():
    pass

@router.delete("/delete")
async def delete_prompt():
    pass

