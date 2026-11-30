"""模型配置模块的 DTO / VO。"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ModelCreateDTO(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=128)
    provider: str = Field("custom", max_length=32)
    model_name: str = Field(..., min_length=1, max_length=128)
    base_url: str = Field(..., min_length=1, max_length=512)
    api_key: str = Field(..., min_length=1)
    context_window: int = Field(128000, gt=0)
    max_output_tokens: int = Field(4096, gt=0)
    is_default: bool = False
    is_active: bool = True


class ModelModifyDTO(BaseModel):
    """修改模型配置；id 必传，其余字段不传表示保持原值。"""

    id: str
    display_name: str | None = Field(None, max_length=128)
    provider: str | None = Field(None, max_length=32)
    model_name: str | None = Field(None, max_length=128)
    base_url: str | None = Field(None, max_length=512)
    api_key: str | None = None
    context_window: int | None = Field(None, gt=0)
    max_output_tokens: int | None = Field(None, gt=0)
    is_default: bool | None = None
    is_active: bool | None = None


class ModelVO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    display_name: str
    provider: str
    model_name: str
    base_url: str | None
    context_window: int
    max_output_tokens: int
    masked_key: str
    is_default: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ModelTestDTO(BaseModel):
    id: str


class ModelTestVO(BaseModel):
    success: bool
    latency_ms: int
    message: str
