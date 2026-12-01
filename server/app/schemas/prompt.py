"""系统提示词模块的 DTO / VO。"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PromptCreateDTO(BaseModel):
    name: str = Field(..., min_length=1, max_length=256)
    prompt: str = Field(..., min_length=1)


class PromptModifyDTO(BaseModel):
    """修改提示词；id 必传，其余字段不传表示保持原值。"""

    id: int = Field(..., ge=0)
    name: str | None = Field(None, min_length=1, max_length=256)
    prompt: str | None = Field(None, min_length=1)


class PromptVO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    prompt: str
    created_at: datetime
    updated_at: datetime
