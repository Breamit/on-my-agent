import { JWT_TOKEN_KEY, USER_ID, USER_NAME, USER_NICKNAME } from "../constant/store";

/** 本地保存的当前用户信息 */
export interface StoredUser {
  username: string;
  nickname: string;
  id: string;
}

/** 读取 JWT，未登录时返回空字符串 */
export function getJwtToken(): string {
  try {
    return localStorage.getItem(JWT_TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

/** 保存 JWT，登录成功后调用 */
export function setJwtToken(token: string): void {
  try {
    localStorage.setItem(JWT_TOKEN_KEY, token);
  } catch (error) {
    console.warn('保存登录令牌失败：', error);
  }
}

/** 清除 JWT，退出登录时调用 */
export function clearJwtToken(): void {
  try {
    localStorage.removeItem(JWT_TOKEN_KEY);
  } catch {
    // 存储不可用时忽略
  }
}

/** 是否已登录：以本地 jwt-token 是否为空为准 */
export function hasJwtToken(): boolean {
  return getJwtToken().length > 0;
}

/** 保存当前用户信息 */
export function setStoredUser(user: StoredUser): void {
  try {
    localStorage.setItem(USER_ID, user.id);
    localStorage.setItem(USER_NAME, user.username);
    localStorage.setItem(USER_NICKNAME, user.nickname);
  } catch (error) {
    console.warn('保存用户信息失败：', error);
  }
}

/** 读取当前用户信息，未登录时返回 null */
export function getStoredUser(): StoredUser | null {
  try {
    const username = localStorage.getItem(USER_NAME);
    if (!username) return null;
    return {
      id: localStorage.getItem(USER_ID) ?? '',
      username,
      nickname: localStorage.getItem(USER_NICKNAME) ?? username,
    };
  } catch {
    return null;
  }
}

/** 清除当前用户信息 */
export function clearStoredUser(): void {
  try {
    localStorage.removeItem(USER_ID);
    localStorage.removeItem(USER_NAME);
    localStorage.removeItem(USER_NICKNAME);
  } catch {
    // 存储不可用时忽略
  }
}
