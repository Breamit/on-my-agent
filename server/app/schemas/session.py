"""会话模块的 DTO / VO。"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SessionCreateDTO(BaseModel):
    model_config_id: str
    title: str | None = Field(None, max_length=128)
    system_prompt: int = Field(0, ge=0)


class SessionModifyDTO(BaseModel):
    """修改会话；id 必传，其余字段不传表示保持原值。"""

    id: str
    title: str | None = Field(None, max_length=128)
    model_config_id: str | None = None
    system_prompt: int | None = Field(None, ge=0)
    is_pinned: bool | None = None


class SessionVO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    model_config_id: str | None
    system_prompt: int
    input_token_used: int
    output_token_used: int
    is_pinned: bool
    last_conversation_at: datetime | None
    created_at: datetime
    updated_at: datetime


class SessionTitleVO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
