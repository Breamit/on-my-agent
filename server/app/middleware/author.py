# app/middleware/author.py
from fnmatch import fnmatchcase

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.common.context import context
from app.common.errors import AppError
from app.common.jwt import parse_jwt
from app.common.response import Result

# 认证拦截器自己的放行路径；其他拦截器需要排除路径时各自维护，不共用。
# 支持 fnmatch 通配符：
#   *      匹配任意字符，包括 /，如 /api/v1/public/*
#   ?      匹配单个字符
#   [abc]  匹配字符集合
AUTH_EXCLUDE_PATTERNS = [
    "/docs",
    "/docs/oauth2-redirect",
    "/redoc",
    "/openapi.json",
    "/api/v1/user/login",
]


class AuthMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, exclude_patterns: list[str] | None = None):
        super().__init__(app)
        self.exclude_patterns = exclude_patterns or AUTH_EXCLUDE_PATTERNS

    def _is_excluded(self, path: str) -> bool:
        """按通配符判断当前拦截器是否放行该路径。"""
        normalized = path.rstrip("/") or "/"
        return any(
            fnmatchcase(normalized, pattern.rstrip("/") or "/")
            for pattern in self.exclude_patterns
        )

    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS" or self._is_excluded(request.url.path):
            return await call_next(request)

        auth = request.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return JSONResponse(
                status_code=401,
                content=Result.fail(1002, "未登录").model_dump(),
            )

        try:
            payload = parse_jwt(auth.removeprefix("Bearer ").strip())
        except AppError as exc:
            return JSONResponse(
                status_code=401,
                content=Result.fail(exc.code, exc.message).model_dump(),
            )

        user_id = payload.get("user_id")
        if not user_id:
            return JSONResponse(
                status_code=401,
                content=Result.fail(1002, "Token 无效").model_dump(),
            )

        request.state.user_id = user_id   # 接口里也可以直接用 request
        ctx_token = context.set(payload)
        try:
            return await call_next(request)
        finally:
            context.reset(ctx_token)
