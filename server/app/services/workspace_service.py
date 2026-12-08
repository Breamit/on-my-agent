"""工作区业务：只对前端暴露相对路径，不泄露服务器磁盘结构。"""

import mimetypes
import uuid
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.config import settings
from app.common.context import context
from app.common.errors import AppError
from app.schemas.workspace import WorkspaceEntryVO, WorkspaceListVO, WorkspacePathDTO


def _user_root(user_id: str) -> Path:
    return (Path(settings.workspace_root) / user_id).resolve()


def _resolve(root: Path, rel_path: str) -> Path:
    """把相对路径解析到工作区内；越界统一抛 4001。"""
    if rel_path in ("", "/"):
        return root

    if Path(rel_path).is_absolute() or ".." in Path(rel_path).parts:
        raise AppError(4001, "路径越界")

    target = (root / rel_path).resolve()
    if not target.is_relative_to(root):
        raise AppError(4001, "路径越界")
    return target


def _rel(root: Path, path: Path) -> str:
    """转成相对根目录的路径，根目录返回空串。"""
    rel = path.relative_to(root)
    return "" if str(rel) == "." else rel.as_posix()


def _display_name(path: Path) -> str:
    """去掉磁盘文件名里的 36 位 UUID 前缀，只暴露原始文件名。"""
    prefix, sep, rest = path.name.partition("_")
    if sep and len(prefix) == 36:
        try:
            uuid.UUID(prefix)
        except ValueError:
            return path.name
        return rest or path.name
    return path.name


async def list(dto: WorkspacePathDTO) -> WorkspaceListVO:
    user_id = context.data.get("user_id")
    if not user_id:
        raise AppError(1002, "用户未登录")

    root = _user_root(user_id)
    target = _resolve(root, dto.path)

    if not target.is_dir():
        raise AppError(2001, "路径不存在或不是目录")

    vo = WorkspaceListVO(
        path=_rel(root, target),
        parent_path=None if target == root else _rel(root, target.parent),
    )

    # 目录在前，同类按名称升序
    for p in sorted(target.iterdir(), key=lambda item: (item.is_file(), item.name.lower())):
        is_dir = p.is_dir()
        st = p.stat()
        mime_type, _ = mimetypes.guess_type(p.name)

        vo.entries.append(
            WorkspaceEntryVO(
                name=p.name if is_dir else _display_name(p),
                path=_rel(root, p),
                type="dir" if is_dir else "file",
                size=0 if is_dir else st.st_size,
                mime_type=None if is_dir else mime_type,
                updated_at=datetime.fromtimestamp(st.st_mtime, tz=timezone.utc),
            )
        )

    return vo


async def create_user_workspace(uid: str) -> None:
    """创建用户工作区目录；已存在时无副作用。"""
    _user_root(uid).mkdir(parents=True, exist_ok=True)
