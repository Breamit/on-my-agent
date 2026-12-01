"""对话模块的 DTO / VO。"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ChatSendDTO(BaseModel):
    session_id: str
    # 客户端生成的用户消息 UUID，用于幂等
    message_id: str
    content: str
    # 引用工作区文件 ID 列表
    attachments: list[str] = Field(default_factory=list)
    # 临时覆盖会话模型配置，不传则用会话配置
    model_config_id: str | None = None


class ChatStopDTO(BaseModel):
    session_id: str
    message_id: str


class ChatRegenerateDTO(BaseModel):
    session_id: str
    message_id: str


class MessageVO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    session_id: str
    parent_id: str | None
    seq: int
    model_config_id: str | None
    model_name: str | None
    role: str
    content: str
    reasoning_content: str | None
    input_token: int
    output_token: int
    msg_status: int
    error_message: str | None
    created_at: datetime
