"""增量同步模块的 DTO / VO。"""

from pydantic import BaseModel, Field

from app.schemas.chat import MessageVO
from app.schemas.session import SessionVO


class SyncPullVO(BaseModel):
    sessions: list[SessionVO] = Field(default_factory=list)
    messages: list[MessageVO] = Field(default_factory=list)
    deleted_session_ids: list[str] = Field(default_factory=list)
    deleted_message_ids: list[str] = Field(default_factory=list)
    # 下次拉取时原样传回
    next_since: str


class SyncPushDTO(BaseModel):
    sessions: list[SessionVO] = Field(default_factory=list)
    messages: list[MessageVO] = Field(default_factory=list)


class SyncPushVO(BaseModel):
    accepted_session_ids: list[str] = Field(default_factory=list)
    accepted_message_ids: list[str] = Field(default_factory=list)
    conflicts: list[str] = Field(default_factory=list)
