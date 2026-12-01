/** 系统提示词 VO，id 为 0 表示默认提示词 */
export interface PromptVO {
  id: number;
  name: string;
  prompt: string;
  created_at: string;
  updated_at: string;
}

/** 新增提示词 DTO */
export interface PromptCreateDTO {
  name: string;
  prompt: string;
}

/** 修改提示词 DTO */
export interface PromptModifyDTO {
  id: number;
  name?: string;
  prompt?: string;
}
