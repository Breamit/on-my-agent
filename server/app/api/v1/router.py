"""v1 版本路由聚合。

新模块在这里 include_router 注册即可，main.py 不用改。
"""

from fastapi import APIRouter

from app.api.v1 import user_controller ,\
    model_controller , prompt_controller ,session_controller , \
    chat_controller , workspace_controller

api_router = APIRouter()
api_router.include_router(user_controller.router)
api_router.include_router(model_controller.router)
api_router.include_router(prompt_controller.router)
api_router.include_router(session_controller.router)
api_router.include_router(chat_controller.router)
api_router.include_router(workspace_controller.router)
