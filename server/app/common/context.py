"""请求级上下文，替代 ThreadLocal。

用法：
    from app.common.context import context

    user_id = context.data["user_id"]

数据由中间件在 JWT 校验通过后写入，请求结束自动清理。
请求外访问时 data 是空字典。
"""

from contextvars import ContextVar, Token

_current: ContextVar[dict | None] = ContextVar("request_context", default=None)


class Context:
    @property
    def data(self) -> dict:
        """当前请求的上下文数据。"""
        value = _current.get()
        return value if value is not None else {}

    def set(self, data: dict) -> Token[dict | None]:
        return _current.set(data)

    def reset(self, token: Token[dict | None]) -> None:
        _current.reset(token)


context = Context()
