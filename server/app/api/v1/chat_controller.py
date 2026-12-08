from fastapi import APIRouter, Depends , Query
from sqlalchemy.ext.asyncio import AsyncSession


from app.common.response import Result , PageResult
from app.utils.db import get_db
from app.utils.logger import get_logger
from app.common.context import context
from sse_starlette import EventSourceResponse
from app.schemas.chat import ChatRegenerateDTO , ChatSendDTO , ChatStopDTO ,MessageVO
from app.services import chat_service



router = APIRouter(prefix="/chat", tags=["chat"])
log = get_logger(__name__)




@router.post("/send" , responses={200 : {"content" : {"text/event-stream":{}}}} , summary= "模型对话接口")
async def send_chat(
    dto: ChatSendDTO ,
    db: AsyncSession = Depends(get_db)
) :
    log.info("%s发送对话,session_id=%s, message_id=%s" , context.data["user_id"] , dto.session_id , dto.message_id)
    events = await chat_service.send_chat(db , dto)
    return EventSourceResponse(events , ping=15)

@router.get("/history" , response_model=Result[list[MessageVO]] , description="获取消息历史")
async def get_chat_history(
    session_id : str = Query(... , alias="session_id") , 
    before_seq : int | None = Query(None , alias="before_seq") , 
    limit : int = Query(50 , ge=1 , le=200 , alias="limit") , 
    db : AsyncSession = Depends(get_db)
) -> Result[list[MessageVO]]:
    log.info("获取消息历史，用户ID%s , 对话ID%s , 上一个序列%s" , context.data.get("user_id") , session_id , before_seq)
    return Result.ok(await chat_service.get_chat_history(
        db , session_id , before_seq , limit
    ))

@router.post("/stop" , response_model=Result[None] , summary="停止生成")
async def stop_chat(
    dto: ChatStopDTO ,
    db: AsyncSession = Depends(get_db) 
):
    log.info("中止生成 session_id%s , message_id%s" , dto.session_id , dto.message_id)
    await chat_service.stop_chat(db , dto)
    return Result.ok()




