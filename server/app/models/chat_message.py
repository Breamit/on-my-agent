"""对话消息实体，对应 `chat_message` 表。"""

from datetime import datetime

from sqlalchemy import BigInteger, DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class ChatMessage(Base):
    __tablename__ = "chat_message"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    session_id: Mapped[str] = mapped_column(String(36))
    # 父消息 ID，用于重新生成 / 分支切换
    parent_id: Mapped[str | None] = mapped_column(String(36))
    # 会话内顺序，单调递增，不依赖 created_at 排序
    seq: Mapped[int] = mapped_column(BigInteger)
    model_config_id: Mapped[str | None] = mapped_column(String(36))
    # 生成时的模型名快照，模型配置删除后仍可追溯
    model_name: Mapped[str | None] = mapped_column(String(128))
    role: Mapped[str] = mapped_column(String(16))
    content: Mapped[str | None] = mapped_column(Text)
    reasoning_content: Mapped[str | None] = mapped_column(Text)
    input_token: Mapped[int] = mapped_column(Integer, default=0)
    output_token: Mapped[int] = mapped_column(Integer, default=0)
    # 0 正常，1 生成中，2 失败，3 撤回
    msg_status: Mapped[int] = mapped_column(Integer, default=0)
    error_message: Mapped[str | None] = mapped_column(String(512))
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime, default=None)
