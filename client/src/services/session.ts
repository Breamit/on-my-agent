import {
  SESSION_DELETE_URL,
  SESSION_DETAIL_URL,
  SESSION_LIST_URL,
  SESSION_MODIFY_URL,
  SESSION_NEW_URL,
  SESSION_TITLE_URL,
} from '../constant/url';
import type {
  PageResult,
  SessionCreateDTO,
  SessionModifyDTO,
  SessionTitleVO,
  SessionVO,
} from '../types';
import { ensureResult, httputils, unwrapResult } from '../utils/httputils';

/**
 * 会话接口层。
 * 标题由首条消息生成，客户端只负责列表、新建、改名、置顶和删除。
 */

/** 查询会话列表；服务端已按置顶、最近对话时间排序 */
export async function listSessions(
  page = 1,
  pageSize = 20,
  keyword?: string,
): Promise<PageResult<SessionVO>> {
  return unwrapResult(
    await httputils.get<PageResult<SessionVO>>(SESSION_LIST_URL, {
      params: { page, page_size: pageSize, keyword },
    }),
  );
}

/** 新建会话；model_config_id 必须是当前用户已启用的模型配置 */
export async function createSession(dto: SessionCreateDTO): Promise<SessionVO> {
  return unwrapResult(await httputils.post<SessionVO>(SESSION_NEW_URL, dto));
}

/** 获取会话标题，用于首条消息后轮询自动生成的标题 */
export async function getSessionTitle(sessionId: string): Promise<SessionTitleVO> {
  return unwrapResult(
    await httputils.get<SessionTitleVO>(SESSION_TITLE_URL, {
      params: { session_id: sessionId },
    }),
  );
}

/** 获取会话详情 */
export async function getSessionDetail(sessionId: string): Promise<SessionVO> {
  return unwrapResult(
    await httputils.get<SessionVO>(SESSION_DETAIL_URL, {
      params: { session_id: sessionId },
    }),
  );
}

/** 修改会话：标题、模型、提示词、置顶 */
export async function updateSession(dto: SessionModifyDTO): Promise<SessionVO> {
  return unwrapResult(await httputils.put<SessionVO>(SESSION_MODIFY_URL, dto));
}

/** 删除会话（服务端软删除，后续同步下发墓碑） */
export async function deleteSession(sessionId: string): Promise<void> {
  ensureResult(
    await httputils.delete<null>(SESSION_DELETE_URL, {
      params: { session_id: sessionId },
    }),
  );
}
