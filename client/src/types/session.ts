/** 会话 VO */
export interface SessionVO {
  id: string;
  title: string;
  model_config_id: string;
  /** 提示词 ID，0 为默认 */
  system_prompt: number;
  input_token_used: number;
  output_token_used: number;
  is_pinned: boolean;
  last_conversation_at: string | null;
  created_at: string;
  updated_at: string;
}

/** 新建会话 DTO */
export interface SessionCreateDTO {
  model_config_id: string;
  title?: string;
  system_prompt?: number;
}

/** 会话标题 VO */
export interface SessionTitleVO {
  id: string;
  title: string;
}

/** 修改会话 DTO */
export interface SessionModifyDTO {
  id: string;
  title?: string;
  model_config_id?: string;
  system_prompt?: number;
  is_pinned?: boolean;
}
