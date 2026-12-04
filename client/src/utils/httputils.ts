import { fetch as tauriFetch } from '@tauri-apps/plugin-http';
import { clearJwtToken, getJwtToken } from '../services/auth';
import type { Result } from '../types';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';
type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  /** URL 查询参数 */
  params?: Record<string, QueryValue>;
  /** 用于取消请求 */
  signal?: AbortSignal;
}

/** 在完整地址上追加查询参数 */
function buildUrl(url: string, params?: Record<string, QueryValue>): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`请求地址必须是完整 URL：${url}`);
  }

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        parsed.searchParams.set(key, String(value));
      }
    }
  }

  return parsed.toString();
}

/** 从后端 Result 里取数据，失败直接抛错 */
export function unwrapResult<T>(result: Result<T>): T {
  if (result.code !== 0 || result.data === null || result.data === undefined) {
    throw new Error(result.message || '请求失败');
  }
  return result.data;
}

/** 只校验业务是否成功，不取 data；用于删除等返回 null 的接口 */
export function ensureResult(result: Result<unknown>): void {
  if (result.code !== 0) {
    throw new Error(result.message || '请求失败');
  }
}

/**
 * 走后端 Rust 的 HTTP 请求，调用方传入完整 URL。
 * 返回后端统一的 Result<T>，业务错误由调用方用 unwrapResult 处理。
 */
async function request<T>(
  method: HttpMethod,
  url: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<Result<T>> {
  const token = getJwtToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await tauriFetch(buildUrl(url, options.params), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: options.signal,
    connectTimeout: 15000,
  });

  if (response.status === 401) {
    clearJwtToken();
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // 非 JSON 响应交给下面的错误处理
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'message' in payload
        ? String((payload as { message?: unknown }).message)
        : `请求失败（${response.status}）`;
    throw new Error(message);
  }

  if (!payload || typeof payload !== 'object' || !('code' in payload)) {
    throw new Error('响应格式错误');
  }

  return payload as Result<T>;
}

/** 统一 HTTP 工具，暂时只提供 get / post / put / delete */
export const httputils = {
  get<T>(url: string, options?: RequestOptions): Promise<Result<T>> {
    return request<T>('GET', url, undefined, options);
  },
  post<T>(url: string, body?: unknown, options?: RequestOptions): Promise<Result<T>> {
    return request<T>('POST', url, body, options);
  },
  put<T>(url: string, body?: unknown, options?: RequestOptions): Promise<Result<T>> {
    return request<T>('PUT', url, body, options);
  },
  delete<T>(url: string, options?: RequestOptions): Promise<Result<T>> {
    return request<T>('DELETE', url, undefined, options);
  },
};
