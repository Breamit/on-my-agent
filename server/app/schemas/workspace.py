"""工作区模块的 DTO / VO。

工作区直接落在文件系统（`workspace/{user_id}/`），不建文件表，
因此只有 DTO / VO，没有对应的 ORM 实体。
"""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class WorkspacePathDTO(BaseModel):
    # 相对工作区根目录的路径；根目录传 "" 或 "/"
    path: str = ""


class WorkspaceRawDTO(BaseModel):
    path: str
    # False 内联展示，True 作为附件下载
    download: bool = False


class WorkspaceDeleteDTO(BaseModel):
    path: str
    # 删除非空目录时必须为 True
    recursive: bool = False


class WorkspaceEntryVO(BaseModel):
    # 显示名称原始文件名
    name: str
    # 相对工作区根目录的路径
    path: str
    type: Literal["file", "dir"]
    size: int = 0
    mime_type: str | None = None
    updated_at: datetime


class WorkspaceListVO(BaseModel):
    # 当前目录，根目录为 ""
    path: str
    # 上级目录，根目录为 None
    parent_path: str | None = None
    entries: list[WorkspaceEntryVO] = Field(default_factory=list)


class WorkspacePreviewVO(BaseModel):
    path: str
    name: str
    # text 直接带内容；binary 需要再调 workspace/raw；unsupported 只能下载
    kind: Literal["text", "binary", "unsupported"]
    mime_type: str
    size: int
    content: str | None = None
    truncated: bool = False
    encoding: str | None = None
