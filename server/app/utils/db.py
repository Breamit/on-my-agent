"""数据库连接。

表结构由 DBA / 部署脚本执行 server/script.sql 维护，应用启动和业务代码都不执行 DDL。
应用只负责连接、读写，数据库账号建议只授予 DML 权限。

用法：
    # 接口：依赖注入一个请求级 Session
    from fastapi import Depends
    from sqlalchemy.ext.asyncio import AsyncSession
    from app.utils.db import get_db

    async def endpoint(db: AsyncSession = Depends(get_db)):
        ...

    # 脚本 / 后台任务：自己开 Session，事务手动 commit
    from app.utils.db import SessionLocal

    async with SessionLocal() as db:
        await db.commit()
"""

from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.common.config import settings

engine = create_async_engine(
    settings.database_url,
    echo=False,
    pool_pre_ping=True,
    pool_recycle=3600,
)

SessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI 依赖：每个请求一个 Session，异常自动回滚。"""
    async with SessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
