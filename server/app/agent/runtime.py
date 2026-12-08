"""Agent 运行时入口。

当前是伪装实现：只按字符流式返回固定文本，不调用真实模型。
以后 ReAct / 工具循环在这里替换，chat_service 不需要改。
"""

import asyncio
from collections.abc import AsyncIterator

from app.agent.events import AgentEvent

from langchain.chat_models import init_chat_model
from langchain.messages import SystemMessage, HumanMessage, AIMessage , ToolMessage

from app.common.config import settings
from app.utils.logger import get_logger
from app.agent.tools.fs.fs import readText


TOOL_MAP = {readText.name:readText}

log = get_logger(__name__)

_FAKE_REPLY = "这是伪装 Agent 的流式回复，真实模型调用还未接入。"


def _to_lc_messages(messages: list[dict]) -> list:
    """service 组装的普通 dict → LangChain 消息。"""
    result = []
    for msg in messages:
        role = msg.get("role")
        content = msg.get("content") or ""
        if role == "system":
            result.append(SystemMessage(content=content))
        elif role == "assistant":
            result.append(AIMessage(content=content))
        elif role == "tool":
            result.append(
                ToolMessage(content=content, tool_call_id=msg.get("tool_call_id", ""))
            )
        else:
            result.append(HumanMessage(content=content))
    return result


def _chunk_text(chunk) -> str:
    """兼容字符串和 content blocks 两种流式返回。"""
    content = getattr(chunk, "content", "")
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            part.get("text", "")
            for part in content
            if isinstance(part, dict) and part.get("type") == "text"
        )
    return ""

# fake run
async def frun(
    messages: list[dict],
    model_name: str,
    base_url: str,
    api_key: str,
    max_output_tokens: int,
    stop_event: asyncio.Event | None = None,
) -> AsyncIterator[AgentEvent]:
    """产出 Agent 事件流；参数为以后真实调用预留。"""
    text = f"（伪装 Agent，收到 {len(messages)} 条上下文）{_FAKE_REPLY}"

    for ch in text:
        # 用户点击停止时，在下一个字符前退出
        if stop_event is not None and stop_event.is_set():
            yield AgentEvent("stopped")
            return
        yield AgentEvent("delta", {"content": ch})
        await asyncio.sleep(0.02)

    yield AgentEvent(
        "usage",
        {"input_token": 0, "output_token": 0, "finish_reason": "stop"},
    )

async def run(
    messages: list[dict],
    model_name: str,
    base_url: str,
    api_key: str,
    max_output_tokens: int,
    stop_event: asyncio.Event | None = None,
) -> AsyncIterator[AgentEvent]:
    """调用 OpenAI 兼容模型，产出流式事件；工具循环后续在这里扩展。"""
    _model = init_chat_model(
        model_name,
        model_provider="openai",
        base_url=base_url,
        api_key=api_key,
        max_tokens=max_output_tokens,
        timeout=settings.llm_timeout,
        streaming=True,
        stream_usage=True,
    )

    model = _model.bind_tools(
        list(TOOL_MAP.values())
    )

    lc_message = _to_lc_messages(messages)
    input_token = 0
    output_token = 0
    finish_reason = None

    try:
        for _ in range(settings.agent_max_turns):
            chunks = []
            call_input = 0
            call_output = 0

            async for chunk in model.astream(lc_message):
                if stop_event is not None and stop_event.is_set():
                    yield AgentEvent("stopped")
                    return
                chunks.append(chunk)

                text = _chunk_text(chunk)

                if text:
                    yield AgentEvent("delta" , {"content" : text})

                usage = getattr(chunk , "usage_metadata" , None)

                if usage:
                    call_input = usage.get("input_tokens" , call_input)
                    call_output = usage.get("output_tokens" , call_output)


            input_token += call_input
            output_token += call_output

            if not chunks:
                raise RuntimeError("模型未返回任何数据")

            full = chunks[0]

            for c in chunks[1:]:
                full += c

            finish_reason = (
                getattr(full , "response_metadata" , {}) or {}
            ).get("finish_reason") or finish_reason


            if not full.tool_calls:
                yield AgentEvent("usage", {
                    "input_token": input_token,
                    "output_token": output_token,
                    "finish_reason": finish_reason or "stop",
                })
                return

            # 有工具调用
            lc_message.append(full)
            for call in full.tool_calls:
                name = call.get("name") or ""
                args = call.get("args") or {}
                call_id = call.get("id") or ""

                yield AgentEvent(
                    "tool_call" ,
                    {
                        "id" : call_id,
                        "name" : name , 
                        "args" : args
                    }
                )

                tool = TOOL_MAP.get(name)

                if tool is None:
                    result = f"未知工具:{name}"
                else :
                    try:
                        result = await tool.ainvoke(args)
                    except Exception as e:
                        log.exception("工具执行失败:%s" , name)
                        result = "工具执行失败"

                result_text = result if isinstance(result , str) else str(result)
                yield AgentEvent("tool_result", {
                    "id": call_id,
                    "name": name,
                    "content": result_text,
                })
                lc_message.append(
                    ToolMessage(content=result_text, tool_call_id=call_id)
                )
        
        yield AgentEvent("usage", {
            "input_token": input_token,
            "output_token": output_token,
            "finish_reason": "max_turns",
        })
    except asyncio.CancelledError:
        raise
    except Exception as exc:
        log.exception("模型调用失败：%s", exc)
        yield AgentEvent("error", {"message": "模型调用失败"})