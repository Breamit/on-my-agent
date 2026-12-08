"""会话实体，对应 `session` 表。"""

from datetime import datetime

from sqlalchemy import BigInteger, Boolean, DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Session(Base):
    __tablename__ = "session"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    title: Mapped[str] = mapped_column(String(128), default="")
    user_id: Mapped[str] = mapped_column(String(36))
    # NULL 表示跟随用户默认模型
    model_config_id: Mapped[str | None] = mapped_column(String(36))
    # 系统提示词 ID，0 为内置默认提示词
    system_prompt: Mapped[int] = mapped_column(Integer, default=0)
    # 更早对话的摘要；NULL 表示没有压缩过
    context_summary: Mapped[str | None] = mapped_column(Text, default=None)
    # 摘要覆盖到的消息序号；0 表示未压缩，seq <= 该值的消息不再逐条进上下文
    summary_until_seq: Mapped[int] = mapped_column(BigInteger, default=0)
    input_token_used: Mapped[int] = mapped_column(BigInteger, default=0)
    output_token_used: Mapped[int] = mapped_column(BigInteger, default=0)
    is_pinned: Mapped[bool] = mapped_column(Boolean, default=False)
    last_conversation_at: Mapped[datetime | None] = mapped_column(DateTime, default=None)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime, default=None)
