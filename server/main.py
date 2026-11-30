"""启动入口

运行：
    python main.py
或：
    uvicorn main:app --reload
"""

from fastapi import FastAPI

from app.api.v1.router import api_router
from app.common.config import settings
from app.middleware.middleware import setup_middlewares
from app.utils.logger import get_logger, setup_logging

logger = get_logger(__name__)


def create_app() -> FastAPI:
    """初始化各模块并组装 FastAPI 应用。"""
    setup_logging()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        debug=settings.debug,
    )

    # 中间件拦截器（CORS、JWT 认证）
    setup_middlewares(app)

    # 所有 v1 接口统一挂在 /api/v1 下
    app.include_router(api_router, prefix=settings.api_v1_prefix)

    logger.info(
        "应用启动：%s v%s（debug=%s）",
        settings.app_name,
        settings.app_version,
        settings.debug,
    )
    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_config=None,
        reload_excludes=[
            "logs/*",
            "*.log",
            "__pycache__/*",
            "*.pyc",
            ".venv/*",
        ],
    )
