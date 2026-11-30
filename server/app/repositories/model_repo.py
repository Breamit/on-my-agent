"""模型配置表的数据访问。"""

from sqlalchemy import update , select , func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.model import Model


async def add(db: AsyncSession, model: Model) -> None:
    """把新实体加入会话，由 Service 统一提交。"""
    db.add(model)


async def clear_default(db: AsyncSession, user_id: str) -> None:
    """取消该用户已有的默认模型。"""
    await db.execute(
        update(Model)
        .where(Model.user_id == user_id, Model.is_default.is_(True))
        .values(is_default=False)
    )

async def get_by_id(
    db: AsyncSession, model_id: str, user_id: str
) -> Model | None:
    return await db.scalar(
        select(Model).where(
            Model.id == model_id,
            Model.user_id == user_id,
            Model.deleted_at.is_(None),
        )
    )


async def delete_by_id(db: AsyncSession , model_id: str , user_id: str) -> bool:
    res = await db.execute(
        update(Model)
        .where(
            Model.id == model_id , 
            Model.user_id == user_id,
            Model.deleted_at.is_(None)
        )
        .values(deleted_at=func.now())
    )
    return res.rowcount > 0


async def select_by_user_id(
    db: AsyncSession, user_id: str, only_active: bool = True
) -> list[Model]:
    """查询用户的模型配置：跳过软删除，默认只返回启用的。"""
    stmt = select(Model).where(
        Model.user_id == user_id, Model.deleted_at.is_(None)
    )
    if only_active:
        stmt = stmt.where(Model.is_active.is_(True))
    stmt = stmt.order_by(Model.is_default.desc(), Model.created_at.desc())

    return list((await db.scalars(stmt)).all())
