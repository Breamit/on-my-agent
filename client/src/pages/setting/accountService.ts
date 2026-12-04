import { REQUEST } from '../../constant/url';
import type { UserVO } from '../../types';
import { httputils, unwrapResult } from '../../utils/httputils';

/**
 * 账号信息接口层。
 * 页面只负责收集数据，参数校验和请求都集中在这里。
 */

/** 占位账号数据，未登录时展示 */
export const DEMO_ACCOUNT: UserVO = {
  id: 'demo-user',
  username: '请登录',
  nickname: '请登录',
  created_at: '2026-01-01T00:00:00Z',
};

export interface UpdateNicknamePayload {
  userId: string;
  nickname: string;
}

export interface UpdatePasswordPayload {
  userId: string;
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/** 修改用户接口的完整地址 */
function modifyUserUrl(userId: string): string {
  return `${REQUEST}/user/modify/${encodeURIComponent(userId)}`;
}

/** 修改昵称：PUT /api/v1/user/modify/{user_id} */
export async function updateNickname(payload: UpdateNicknamePayload): Promise<UserVO> {
  const nickname = payload.nickname.trim();
  if (!nickname) throw new Error('昵称不能为空');
  if (nickname.length > 64) throw new Error('昵称最多 64 个字符');

  return unwrapResult(
    await httputils.put<UserVO>(modifyUserUrl(payload.userId), {
      nickname,
    }),
  );
}

/** 修改密码：确认密码只在前端校验，不提交给后端 */
export async function updatePassword(payload: UpdatePasswordPayload): Promise<UserVO> {
  const { userId, oldPassword, newPassword, confirmPassword } = payload;
  if (!oldPassword || !newPassword || !confirmPassword) {
    throw new Error('请填写完整的密码信息');
  }
  if (newPassword !== confirmPassword) {
    throw new Error('两次输入的新密码不一致');
  }
  if (newPassword.length < 6 || newPassword.length > 64) {
    throw new Error('新密码长度需为 6-64 位');
  }
  if (oldPassword === newPassword) {
    throw new Error('新密码不能与原密码相同');
  }

  return unwrapResult(
    await httputils.put<UserVO>(modifyUserUrl(userId), {
      old_password: oldPassword,
      new_password: newPassword,
    }),
  );
}
