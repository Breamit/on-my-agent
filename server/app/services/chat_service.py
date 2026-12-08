import asyncio
import json
import uuid
from collections.abc import AsyncIterator
from datetime import datetime, timezone
from functools import lru_cache

import tiktoken

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.agent import runtime as agent_runtime
from app.common.context import context
from app.common.errors import AppError
from app.models.chat_message import ChatMessage
from app.models.session import Session
from app.schemas.chat import ChatSendDTO , ChatRegenerateDTO , ChatStopDTO , MessageVO
from app.services import model_service, prompt_service
from app.utils.crypto import decrypt_api_key
from app.utils.db import SessionLocal
from app.utils.logger import get_logger
from app.common.response import PageResult

log = get_logger(__name__)

# 正在生成的 assistant 消息 → 停止信号
_STOP_EVENTS: dict[str, asyncio.Event] = {}


def _event(name: str, data: dict) -> dict:
    # data 必须是字符串：sse_starlette 对 dict 会做 str()，不是 json.dumps
    return {"event": name, "data": json.dumps(data, ensure_ascii=False)}


@lru_cache(maxsize=1)
def _token_encoder() -> tiktoken.Encoding:
    # 用户配置的模型各异，统一用 cl100k_base 估算 token 数
    return tiktoken.get_encoding("cl100k_base")


def _count_tokens(messages: list[dict]) -> int:
    """粗估上下文 token：每条消息约 4 token 结构开销 + 内容。"""
    enc = _token_encoder()
    total = 2
    for msg in messages:
        total += 4 + len(enc.encode(msg.get("content") or ""))
    return total


def _replay(ans: ChatMessage) -> AsyncIterator[dict]:
    """消息已经生成过，直接回放，不重复调用模型。"""

    async def gen():
        yield _event("message_start", {
            "message_id": ans.id,
            "session_id": ans.session_id,
            "role": "assistant",
        })
        yield _event("delta", {
            "message_id": ans.id,
            "content": ans.content or "",
        })
        yield _event("message_end", {
            "message_id": ans.id,
            "input_token": ans.input_token,
            "output_token": ans.output_token,
            "finish_reason": "stop",
        })
        yield _event("done", {
            "session_id": ans.session_id,
            "message_id": ans.id,
            "usage": {
                "input_token": ans.input_token,
                "output_token": ans.output_token,
            },
        })

    return gen()

async def _mark_failed(message_id: str, content: str, reason: str) -> None:
    """断连/异常时用独立会话落库，避免当前请求的 Session 已被取消。"""
    async with SessionLocal() as s:
        await s.execute(
            update(ChatMessage)
            .where(ChatMessage.id == message_id)
            .values(
                content=content,
                msg_status=2,
                error_message=reason[:512],
            )
        )
        await s.commit()


async def send_chat(db: AsyncSession, dto: ChatSendDTO) -> AsyncIterator[dict]:
    # ---------- 开流前：校验、幂等、落库、组装上下文 ----------
    user_id = context.data.get("user_id")
    if not user_id:
        raise AppError(1002, "用户未登录")

    # 锁会话行，保证同一会话并发发消息时 seq 不重复
    session = await db.scalar(
        select(Session)
        .where(
            Session.id == dto.session_id,
            Session.user_id == user_id,
            Session.deleted_at.is_(None),
        )
        .with_for_update()
    )
    if session is None:
        raise AppError(2001, "会话不存在")

    # 本轮模型：请求覆盖 > 会话绑定
    model_conf = await model_service.select_model_confg_by_id(
        db, dto.model_config_id or session.model_config_id
    )
    if model_conf is None or not model_conf.is_active:
        raise AppError(1001, "模型不可用")

    api_key = decrypt_api_key(
        model_conf.api_key_ciphertext,
        model_conf.api_key_nonce,
        model_conf.api_key_salt,
    )

    # 幂等：客户端 message_id 已存在就不重复生成
    old_user = await db.scalar(
        select(ChatMessage).where(
            ChatMessage.id == dto.message_id,
            ChatMessage.session_id == session.id,
        )
    )
    if old_user is not None:
        old_ans = await db.scalar(
            select(ChatMessage)
            .where(
                ChatMessage.parent_id == dto.message_id,
                ChatMessage.role == "assistant",
                ChatMessage.deleted_at.is_(None),
            )
            .order_by(ChatMessage.seq.desc())
        )
        if old_ans is not None and old_ans.msg_status == 0:
            return _replay(old_ans)  # 已经有了，直接回放
        raise AppError(2002, "消息正在生成或已失败")

    # 上下文在开流前组装好，生成器里不再查库
    prompt = await prompt_service.select_prompt_by_id(db, session.system_prompt)

    rows = await db.scalars(
        select(ChatMessage)
        .where(
            ChatMessage.session_id == session.id,
            ChatMessage.deleted_at.is_(None),
            ChatMessage.seq > session.summary_until_seq,
        )
        .order_by(ChatMessage.seq)
    )

    messages: list[dict] = []
    if prompt is not None:
        messages.append({"role": "system", "content": prompt.prompt})
    # 压缩过的更早对话用摘要代替，原消息不删
    if session.summary_until_seq > 0 and session.context_summary:
        messages.append({
            "role": "system",
            "content": f"以下是更早对话的摘要：\n{session.context_summary}",
        })
    for row in rows:
        if row.role in ("user", "assistant") and row.msg_status == 0:
            messages.append({"role": row.role, "content": row.content or ""})
    messages.append({"role": "user", "content": dto.content})

    # 超限直接拦截：预留输出 token，再留 10% 安全余量；不落库、不调模型
    budget = int((model_conf.context_window - model_conf.max_output_tokens) * 0.9)
    input_tokens = _count_tokens(messages)
    if budget <= 0 or input_tokens > budget:
        raise AppError(
            1001,
            f"上下文已超出模型上限（{input_tokens}/{max(budget, 0)} tokens），请先压缩对话",
        )

    # 分配 seq：用户消息 + assistant 占位
    max_seq = await db.scalar(
        select(func.coalesce(func.max(ChatMessage.seq), 0))
        .where(ChatMessage.session_id == session.id)
    ) or 0

    user_msg = ChatMessage(
        id=dto.message_id,
        session_id=session.id,
        parent_id=None,
        seq=max_seq + 1,
        model_config_id=model_conf.id,
        model_name=model_conf.model_name,
        role="user",
        content=dto.content,
        input_token=0,
        output_token=0,
        msg_status=0,
    )
    ans_id = str(uuid.uuid4())
    ans_msg = ChatMessage(
        id=ans_id,
        session_id=session.id,
        parent_id=dto.message_id,
        seq=max_seq + 2,
        model_config_id=model_conf.id,
        model_name=model_conf.model_name,
        role="assistant",
        content="",
        input_token=0,
        output_token=0,
        msg_status=1,  # 生成中
    )

    db.add_all([user_msg, ans_msg])
    await db.commit()

    stop_event = asyncio.Event()
    _STOP_EVENTS[ans_id] = stop_event

    # ---------- 开流后：消费 Agent 事件，映射成 SSE ----------
    async def event_stream():
        parts: list[str] = []
        input_token = 0
        output_token = 0
        finish_reason = None

        try:
            yield _event("message_start", {
                "message_id": ans_id,
                "session_id": session.id,
                "role": "assistant",
            })

            async for ev in agent_runtime.run(
                messages=messages,
                model_name=model_conf.model_name,
                base_url=model_conf.base_url,
                api_key=api_key,
                max_output_tokens=model_conf.max_output_tokens,
                stop_event=stop_event,
            ):
                if ev.type == "delta":
                    text = ev.data.get("content", "")
                    if text:
                        parts.append(text)
                        yield _event("delta", {
                            "message_id": ans_id,
                            "content": text,
                        })
                elif ev.type == "tool_call":
                    yield _event("tool_call", ev.data)
                elif ev.type == "tool_result":
                    yield _event("tool_result", ev.data)
                elif ev.type == "usage":
                    input_token = ev.data.get("input_token", 0)
                    output_token = ev.data.get("output_token", 0)
                    finish_reason = ev.data.get("finish_reason")
                elif ev.type == "stopped":
                    finish_reason = "stopped"
                elif ev.type == "error":
                    raise AppError(3001, ev.data.get("message", "模型调用失败"))

            # 收尾：内容、状态、token、会话计数
            ans_msg.content = "".join(parts)
            ans_msg.input_token = input_token
            ans_msg.output_token = output_token
            ans_msg.msg_status = 0
            session.input_token_used += input_token
            session.output_token_used += output_token
            session.last_conversation_at = datetime.now(timezone.utc)
            await db.commit()

            yield _event("message_end", {
                "message_id": ans_id,
                "input_token": input_token,
                "output_token": output_token,
                "finish_reason": finish_reason,
            })
            yield _event("done", {
                "session_id": session.id,
                "message_id": ans_id,
                "usage": {
                    "input_token": input_token,
                    "output_token": output_token,
                },
            })
        except asyncio.CancelledError:
            # 客户端断开：用独立会话补写已生成的内容
            task = asyncio.create_task(
                _mark_failed(ans_id, "".join(parts), "连接已断开")
            )
            await asyncio.shield(task)
            raise
        except Exception as exc:
            log.exception("对话生成失败：%s", exc)
            await _mark_failed(ans_id, "".join(parts), "模型调用失败")
            yield _event("error", {
                "code": 3001,
                "message": "模型调用失败",
                "message_id": ans_id,
            })
        finally:
            _STOP_EVENTS.pop(ans_id, None)

    return event_stream()

async def get_chat_history(db: AsyncSession , session_id : str , before_seq : int , limit : int) ->list[MessageVO] :
    user_id = context.data.get("user_id")
    if user_id is None:
        raise AppError(1002 , "用户未登录")

    
    # 先校验会话归属，不能只按 session_id 查
    session = await db.scalar(
        select(Session).where(
            Session.id == session_id,
            Session.user_id == user_id,
            Session.deleted_at.is_(None),
        )
    )
    if session is None:
        raise AppError(2001, "会话不存在")

    stmt = select(ChatMessage).where(
        ChatMessage.session_id == session_id,
        ChatMessage.deleted_at.is_(None),
    )
    if before_seq is not None:
        stmt = stmt.where(ChatMessage.seq < before_seq)

    rows = list(
        (
            await db.scalars(
                stmt.order_by(ChatMessage.seq.desc()).limit(limit)
            )
        ).all()
    )
    rows.reverse()  # 数据库按倒序取，返回给前端要升序
    return [MessageVO.model_validate(row) for row in rows]

    
async def stop_chat(db: AsyncSession , dto : ChatStopDTO) -> None :
    user_id = context.data.get("user_id")

    if user_id is None:
        raise AppError(1002 , "用户未登录")

    # 1. 检查会话是否属于用户
    session = db.scalar(
        select(Session)
        .where(
            Session.id == dto.session_id , 
            Session.user_id == user_id ,
            Session.deleted_at.is_(None)
        )
    )

    if session is None:
        raise AppError(2001 , "会话不存在")

    # 2. 确保消息是模型的消息而不是用户的消息
    msg = await db.get(ChatMessage , dto.message_id)

    # 如果消息未查询到或者会话ID对不上，或者输出的角色信息不是模型，就直接停止，工具拦不住
    if msg is None or msg.session_id != dto.session_id or msg.role != "assistant":
        raise AppError(2001 , "消息不存在")

    # 3. 已经结束的消息
    if msg.msg_status != 1:
        return

    # 4. 找到正在生成的任务
    event = _STOP_EVENTS.get(dto.message_id)
    if event is not None:
        event.set()
        return

    # 5. 本进程没有对应的任务
    msg.msg_status = 2
    msg.error_message = "已停止"
    await db.commit()