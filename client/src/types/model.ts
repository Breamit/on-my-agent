/** 模型配置 VO */
export interface ModelVO {
  id: string;
  display_name: string;
  provider: string;
  model_name: string;
  base_url: string | null;
  context_window: number;
  max_output_tokens: number;
  masked_key: string;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** 新增模型配置 DTO */
export interface ModelCreateDTO {
  display_name: string;
  provider?: string;
  model_name: string;
  base_url: string;
  api_key: string;
  context_window?: number;
  max_output_tokens?: number;
  is_default?: boolean;
  is_active?: boolean;
}

/** 修改模型配置 DTO；api_key 不传表示保持原值 */
export interface ModelModifyDTO {
  id: string;
  display_name?: string;
  provider?: string;
  model_name?: string;
  base_url?: string;
  api_key?: string;
  context_window?: number;
  max_output_tokens?: number;
  is_default?: boolean;
  is_active?: boolean;
}

/** 测试模型连接 DTO */
export interface ModelTestDTO {
  id: string;
}

/** 测试模型连接 VO */
export interface ModelTestVO {
  success: boolean;
  latency_ms: number;
  message: string;
}
