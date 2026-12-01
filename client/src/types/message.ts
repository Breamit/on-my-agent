/** 消息 VO */
export interface MessageVO {
  id: string;
  session_id: string;
  parent_id: string | null;
  seq: number;
  model_config_id: string | null;
  model_name: string | null;
  /** system、user、assistant、tool */
  role: string;
  content: string;
  reasoning_content: string | null;
  input_token: number;
  output_token: number;
  /** 0 正常，1 生成中，2 失败，3 撤回 */
  msg_status: number;
  error_message: string | null;
  created_at: string;
}

/** 发送对话 DTO */
export interface ChatSendDTO {
  session_id: string;
  /** 客户端生成的用户消息 UUID，用于幂等 */
  message_id: string;
  content: string;
  /** 引用工作区文件 ID 列表 */
  attachments?: string[];
  model_config_id?: string;
}

/** 停止生成 DTO */
export interface ChatStopDTO {
  session_id: string;
  message_id: string;
}

/** 重新生成 DTO */
export interface ChatRegenerateDTO {
  session_id: string;
  message_id: string;
}

/** SSE 事件名 */
export type ChatStreamEventName =
  | 'message_start'
  | 'delta'
  | 'tool_call'
  | 'tool_result'
  | 'message_end'
  | 'done'
  | 'error';

export interface MessageStartEventData {
  message_id: string;
  session_id: string;
  role: string;
}

export interface DeltaEventData {
  message_id: string;
  content: string;
}

export interface ToolCallEventData {
  run_id: string;
  message_id: string;
  skill: string;
  args: Record<string, unknown>;
}

export interface ToolResultEventData {
  run_id: string;
  status: string;
  summary: string;
  files: string[];
}

export interface MessageEndEventData {
  message_id: string;
  input_token: number;
  output_token: number;
  finish_reason: string;
}

export interface DoneEventData {
  session_id: string;
  message_id: string;
  usage: unknown;
}

export interface ErrorEventData {
  code: number;
  message: string;
  message_id: string;
}
