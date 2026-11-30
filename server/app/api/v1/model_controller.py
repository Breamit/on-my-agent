from fastapi import APIRouter, Depends , Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.response import Result
from app.utils.db import get_db
from app.utils.logger import get_logger
from app.schemas.model import ModelCreateDTO , ModelModifyDTO , ModelTestDTO , ModelTestVO , ModelVO
from app.services import model_service
from app.common.context import context


router = APIRouter(prefix="/model", tags=["model"])
log = get_logger(__name__)

@router.post("/new", response_model=Result[ModelVO], summary="创建模型配置")
async def new_model_config(
    dto: ModelCreateDTO,
    db: AsyncSession = Depends(get_db),
) -> Result[ModelVO]:
    log.info("新增模型配置：%s", dto.display_name)
    return Result.ok(await model_service.new_model_config(db, dto))

@router.delete("/delete" , response_model=Result[str] , summary="删除模型配置")
async def delete_model_config(
    id: str = Query(... , alias="id" , description="模型配置的UUID"),
    db: AsyncSession = Depends(get_db)
) -> Result[str]:
    log.info("删除模型配置%s" , id)
    return Result.ok(await model_service.delete_by_id(
        db , id
    ))

@router.put("/modify" , response_model=Result[ModelVO] , summary="修改模型配置")
async def modify_model_config(
    dto: ModelModifyDTO , 
    db: AsyncSession = Depends(get_db)
) -> Result[ModelVO]:
    log.info("修改模型配置%s" , dto)
    return Result.ok(await model_service.modify(db , dto))



@router.get("/list", response_model=Result[list[ModelVO]], summary="获取用户的配置列表")
async def list_model_config(
    only_active: bool = True,
    db: AsyncSession = Depends(get_db),
) -> Result[list[ModelVO]]:
    log.info("查询模型配置列表：user_id=%s", context.data.get("user_id"))
    return Result.ok(await model_service.list_model_configs(db, only_active))