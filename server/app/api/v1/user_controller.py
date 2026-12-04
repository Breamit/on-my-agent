"""创建用户接口：收 DTO → 调 Service → 返 VO。"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.response import Result , PageResult
from app.schemas.user import UserCreateDTO, UserVO , UserModifyDTO , UserLoginDTO
from app.services import user_service
from app.utils.db import get_db
from app.utils.logger import get_logger
from app.common.context import context

router = APIRouter(prefix="/user", tags=["user"])
log = get_logger(__name__)


@router.post("/create", response_model=Result[UserVO], summary="创建用户")
async def create_user(
    dto: UserCreateDTO,
    db: AsyncSession = Depends(get_db),
) -> Result[UserVO]:
    log.info("创建用户：%s", dto.username)
    return Result.ok(await user_service.create_user(db, dto))

@router.delete("/delete/{user_id}", response_model=Result[bool], summary="删除用户")
async def delete_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
) -> Result[bool]:
    log.info("删除用户：%s", user_id)
    if not await user_service.delete_user(db, user_id):
        return Result.fail(2001, "用户不存在")
    return Result.ok(True)

@router.put("/modify/{user_id}", response_model=Result[UserVO], summary="修改用户信息")
async def modify_user(
    user_id: str,
    dto: UserModifyDTO,
    db: AsyncSession = Depends(get_db),
) -> Result[UserVO]:
    log.info("修改用户：%s", user_id)
    return Result.ok(await user_service.modify_user(db, user_id, dto))

@router.get("/list" , response_model=Result[PageResult[UserVO]] , summary="获取用户信息列表")
async def list_users(
    page: int = 1,
    page_size: int = 20,
    keyword: str = "",
    db: AsyncSession = Depends(get_db)
) -> PageResult[UserVO]:
    log.info("list users")
    res = await user_service.list_users(db , page , page_size , keyword)
    return Result.ok(res)

@router.post("/login" , response_model=Result[str])
async def user_login(
    dto: UserLoginDTO,
    db: AsyncSession = Depends(get_db)
) -> Result[str]:
    log.info("user login:%s" , dto)
    return Result.ok(await user_service.login(db , dto))

@router.get("/me" , response_model=Result[UserVO] , summary="获取对应的用户信息")
async def user_info(
    db: AsyncSession = Depends(get_db)
):
    # 通过携带的JWT令牌判断是谁，返回对应的VO
    log.info("用户%s获取个人信息",context.data["user_id"] or "unknow")
    return Result.ok(await user_service.user_info(db))




