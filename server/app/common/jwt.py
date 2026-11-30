# app/common/jwt.py
from datetime import datetime, timedelta, timezone

import jwt

from app.common.config import settings
from app.common.errors import AppError

ALGORITHM = "HS256"


def create_jwt(claims: dict, ttl_millis: int | None = None) -> str:
    """对应 createJWT：claims 先放，exp 后放（会覆盖 claims 里的 exp）。"""
    ttl = ttl_millis if ttl_millis is not None else settings.jwt_ttl_millis
    payload = {
        **claims,
        "iat": datetime.now(timezone.utc),
        "exp": datetime.now(timezone.utc) + timedelta(milliseconds=ttl),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)


def parse_jwt(token: str) -> dict:
    """对应 parseJWT：返回 claims 字典，过期/伪造统一抛 1002。"""
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise AppError(1002, "登录已过期") from None
    except jwt.InvalidTokenError:
        raise AppError(1002, "Token 无效") from None
