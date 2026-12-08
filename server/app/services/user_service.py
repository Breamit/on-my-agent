"""用户业务：业务判断 + 事务，数据访问交给 Repository。"""

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import AppError
from app.common.response import PageResult
from app.models.user import User
from app.repositories import user_repo
from app.schemas.user import (UserCreateDTO, UserLoginDTO, UserModifyDTO,
                              UserVO)
from app.utils.password import bcrypt, equals
from app.common.jwt import create_jwt
from sqlalchemy import select
from app.common.context import context
from app.services import workspace_service

async def create_user(db: AsyncSession, dto: UserCreateDTO) -> UserVO:
    """创建用户：查重 → 组装实体 → 交给 Repo 入库 → 提交 → 转 VO。"""
    if await user_repo.select_by_username(db, dto.username):
        raise AppError(2002, "用户名已存在")

    user = User(
        id=str(uuid.uuid4()),
        username=dto.username,
        nickname=dto.nickname,
        password=bcrypt(dto.password),
    )
    user_repo.add(db, user)
    await db.commit()   

    # 创建用户目录
    await workspace_service.create_user_workspace(user.id)

    return UserVO.model_validate(user)

async def delete_user(db: AsyncSession, user_id: str) -> bool:
    """删除用户：Repo 执行删除，Service 提交事务。"""
    deleted = await user_repo.delete_by_id(db, user_id)
    await db.commit()
    return deleted

async def modify_user(
    db: AsyncSession, user_id: str, dto: UserModifyDTO
) -> UserVO:
    """按主键定位用户，修改昵称 / 密码。"""
    user = await user_repo.get_by_id(db, user_id)
    if user is None:
        raise AppError(2001, "用户不存在")

    if dto.new_password is not None and dto.old_password is not None:
        if dto.new_password == dto.old_password:
            raise AppError(1001, "新旧密码不得一致")
        if not equals(dto.old_password, user.password):
            raise AppError(1001, "旧密码不正确")
        user.password = bcrypt(dto.new_password)

    if dto.nickname is not None:
        user.nickname = dto.nickname

    await db.commit()
    return UserVO.model_validate(user)

async def is_admin(db: AsyncSession, user_id: str | None) -> bool:
    """判断是否为部署管理员；管理员标记存在 user.is_admin。"""
    if not user_id:
        return False
    user = await user_repo.get_by_id(db, user_id)
    return bool(user and user.is_admin)


async def list_users(db: AsyncSession , page: int , page_size: int , keyword: str) -> PageResult[UserVO]:
    pr = PageResult()
    count = await user_repo.count_by_keyword(db , keyword)
    pr.page = page
    pr.page_size = page_size
    pr.total = count
    res = await user_repo.list_by_keyword(db , page , page_size , keyword)
    pr.items = res
    return pr

async def login(db: AsyncSession , dto: UserLoginDTO) -> str:
    # 先检查密码是否正确
    # 加密的密码
    user = await user_repo.select_by_username(db , dto.username)
    if not equals(raw_password= dto.password , stored_hash=user.password):
        # 密码未通过
        raise AppError("密码错误")
    else:
        return create_jwt(
            {
                "user_id": user.id,
                "username": user.username
            }
        )

async def user_info(db: AsyncSession) -> UserVO:
    res = await db.scalar(
        select(User).where(
            User.id == context.data["user_id"]
        )
    )

    return res
