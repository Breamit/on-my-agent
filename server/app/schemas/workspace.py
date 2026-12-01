"""工作区模块的 VO。

工作区直接落在文件系统（`workspace/{user_id}/`），不建文件表，
因此这里只有 VO，没有对应的 ORM 实体。
"""

from datetime import datetime

from pydantic import BaseModel


class WorkspaceFileVO(BaseModel):
    # 文件 UUID，即磁盘文件名前缀
    file_id: str
    # 原始文件名
    name: str
    # 相对工作区的路径
    path: str
    size: int
    mime_type: str
    updated_at: datetime
