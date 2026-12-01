from fastapi import APIRouter, Depends , Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.context import context
from app.common.response import Result , PageResult
from app.schemas.prompt import PromptCreateDTO , PromptModifyDTO , PromptVO
from app.services import prompt_service , user_service
from app.utils.db import get_db
from app.utils.logger import get_logger


router = APIRouter(prefix="/prompt", tags=["prompt"])
log = get_logger(__name__)

@router.get("/list" , response_model=Result[PageResult[PromptVO]] , summary="查询提示词列表")
async def list_prompt(
    page: int = Query(1 , alias="page"),
    page_size: int = Query(20 , alias="page_size"),
    keyword: str = Query("" , alias="keyword"), 
    db: AsyncSession = Depends(get_db)
):
    log.info("获取提示词列表")
    return Result.ok(await prompt_service.list(db , page , page_size , keyword))


@router.post("/new", response_model=Result[PromptVO], summary="新增提示词")
async def create_prompt(
    dto: PromptCreateDTO,
    db: AsyncSession = Depends(get_db),
) -> Result[PromptVO]:
    log.info("新建提示词：%s", dto.name)
    return Result.ok(await prompt_service.create_prompt(db, dto))

@router.put("/modify" , response_model=Result[PromptVO] , summary="修改提示词")
async def modify_prompt(
    dto: PromptModifyDTO,
    db: AsyncSession = Depends(get_db)
):
    log.info("修改提示词:%s" , dto)
    return Result.ok(await prompt_service.modify_prompt(db , dto))

@router.delete("/delete")
async def delete_prompt(
    id: int = Query(1 , alias="id"),
    db: AsyncSession = Depends(get_db)
):
    log.info("删除提示词：%s" , id)
    return Result.ok(await prompt_service.delete_prompt(db , id))

