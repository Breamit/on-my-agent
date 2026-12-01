import type { UserVO } from '../../types';

/**
 * 账号信息接口层。
 * 页面只负责收集数据，参数校验和后续请求都集中在这里。
 */

/** 占位账号数据，后续替换为 /user/me 返回 */
export const DEMO_ACCOUNT: UserVO = {
  id: 'demo-user',
  username: 'user_id',
  nickname: '示例昵称',
  created_at: '2026-01-01T00:00:00Z',
};

export interface UpdateNicknamePayload {
  nickname: string;
}

export interface UpdatePasswordPayload {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** 修改昵称：校验通过后在这里调用服务端接口 */
export async function updateNickname(payload: UpdateNicknamePayload): Promise<void> {
  const nickname = payload.nickname.trim();
  if (!nickname) throw new Error('昵称不能为空');
  if (nickname.length > 64) throw new Error('昵称最多 64 个字符');

  // TODO: 调用 PUT /api/v1/user/modify/{user_id}
  await delay(300);
}

/** 修改密码：原密码、新密码、确认密码一起传入，校验后提交 */
export async function updatePassword(payload: UpdatePasswordPayload): Promise<void> {
  const { oldPassword, newPassword, confirmPassword } = payload;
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

  // TODO: 调用修改密码接口，旧密码是否正确由服务端校验
  await delay(300);
}
