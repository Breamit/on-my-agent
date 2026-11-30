"""全局中间件配置。

所有中间件集中在这里注册，main.py 只调用 setup_middlewares(app)。

每个中间件自己维护拦截/放行规则（例如 AuthMiddleware 的
AUTH_EXCLUDE_PATTERNS），这里只负责装配和顺序，不共享排除路径。

注册顺序：后注册的中间件在最外层。CORS 放在最后，保证认证失败的 401 响应
也带跨域头，前端才能读到错误信息。
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.common.config import settings
from app.middleware.author import AuthMiddleware


def setup_middlewares(app: FastAPI) -> None:
    """注册全局中间件。"""
    # 认证拦截器：放行路径由 AuthMiddleware 自己维护
    app.add_middleware(AuthMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
