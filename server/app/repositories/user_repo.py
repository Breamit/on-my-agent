"""用户表的数据访问。

只负责用 ORM 读写实体：不写业务判断、不提交事务、不拼 SQL 字符串。
"""

from sqlalchemy import select , delete , func , or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User



async def select_by_username(db: AsyncSession, username: str) -> User | None:
    """按用户名查用户。"""
    return await db.scalar(select(User).where(User.username == username))


async def get_by_id(db: AsyncSession, user_id: str) -> User | None:
    """按主键查用户。"""
    return await db.get(User, user_id)

def add(db: AsyncSession, user: User) -> None:
    """把新实体加入会话，由 Service 统一提交。"""
    db.add(user)

    
async def delete_by_id(db: AsyncSession, user_id: str) -> bool:
    res = await db.execute(delete(User).where(User.id == user_id))
    return res.rowcount > 0

def _keyword_filter(keyword: str):
    return or_(
        User.username.contains(keyword, autoescape=True),
        User.nickname.contains(keyword, autoescape=True),
    )

async def count_by_keyword(db: AsyncSession, keyword: str | None = None) -> int:
    stmt = select(func.count()).select_from(User)
    if keyword:
        stmt = stmt.where(_keyword_filter(keyword))
    return await db.scalar(stmt) or 0


async def list_by_keyword(
    db: AsyncSession,
    page: int,
    page_size: int,
    keyword: str | None = None,
) -> list[User]:
    stmt = select(User)
    if keyword:
        stmt = stmt.where(_keyword_filter(keyword))
    stmt = (
        stmt.order_by(User.created_at.desc(), User.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    return list((await db.scalars(stmt)).all())

