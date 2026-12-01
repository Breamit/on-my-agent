/** 用户信息 VO */
export interface UserVO {
  id: string;
  username: string;
  nickname: string;
  created_at: string;
}

/** 创建用户 DTO */
export interface UserCreateDTO {
  username: string;
  password: string;
  nickname?: string;
}

/** 修改用户 DTO；用户由路径 user_id 定位 */
export interface UserModifyDTO {
  nickname?: string;
  old_password?: string;
  new_password?: string;
}

/** 登录 DTO */
export interface UserLoginDTO {
  username: string;
  password: string;
}

/** 登录成功返回的令牌信息 */
export interface TokenVO {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserVO;
}
