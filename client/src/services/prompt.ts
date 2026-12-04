import {
  PROMPT_DELETE_URL,
  PROMPT_LIST_URL,
  PROMPT_MODIFY_URL,
  PROMPT_NEW_URL,
} from '../constant/url';
import type { PageResult, PromptCreateDTO, PromptModifyDTO, PromptVO } from '../types';
import { ensureResult, httputils, unwrapResult } from '../utils/httputils';

/**
 * 系统提示词接口层。
 * 列表返回完整的 PromptVO（含 prompt 内容），编辑页按 id 从列表里取。
 */

/** 查询提示词列表，page_size 最大 100 */
export async function listPrompts(
  page = 1,
  pageSize = 20,
  keyword?: string,
): Promise<PageResult<PromptVO>> {
  return unwrapResult(
    await httputils.get<PageResult<PromptVO>>(PROMPT_LIST_URL, {
      params: { page, page_size: pageSize, keyword },
    }),
  );
}

// 以下增删改接口属于后续管理页，用户端「我的提示词」只读，暂不调用

/** 新增提示词（需部署管理员） */
export async function createPrompt(dto: PromptCreateDTO): Promise<PromptVO> {
  return unwrapResult(await httputils.post<PromptVO>(PROMPT_NEW_URL, dto));
}

/** 修改提示词（需部署管理员） */
export async function updatePrompt(dto: PromptModifyDTO): Promise<PromptVO> {
  return unwrapResult(await httputils.put<PromptVO>(PROMPT_MODIFY_URL, dto));
}

/** 删除提示词（需部署管理员，id=0 不允许删除） */
export async function deletePrompt(id: number): Promise<void> {
  ensureResult(await httputils.delete<null>(PROMPT_DELETE_URL, { params: { id } }));
}
