"""Agent 运行时事件。

Agent 不感知 SSE，只产出中立事件，由 chat_service 映射成对应事件名。
"""

from dataclasses import dataclass, field


@dataclass(slots=True)
class AgentEvent:
    # delta / tool_call / tool_result / usage / stopped / error
    type: str
    data: dict = field(default_factory=dict)
