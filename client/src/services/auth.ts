/** JWT 在 localStorage 中的键名 */
const JWT_TOKEN_KEY = 'jwt-token';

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
