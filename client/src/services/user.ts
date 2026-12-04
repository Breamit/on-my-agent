import { GET_USER_BASE_INFO, LOGIN_URL } from '../constant/url';
import type { UserLoginDTO, UserVO } from '../types';
import { httputils, unwrapResult } from '../utils/httputils';

/** 登录，成功返回 JWT */
export async function login(dto: UserLoginDTO): Promise<string> {
  return unwrapResult(await httputils.post<string>(LOGIN_URL, dto));
}

/** 获取当前登录用户信息 */
export async function getCurrentUser(): Promise<UserVO> {
  return unwrapResult(await httputils.get<UserVO>(GET_USER_BASE_INFO));
}
