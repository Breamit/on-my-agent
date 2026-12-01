import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/icons';
import type { UserLoginDTO } from '../../types';
import './style.css';

export interface LoginPageProps {
  /** 登录提交回调，业务接入前为空 */
  onLogin?: (payload: UserLoginDTO) => void;
  /** 返回上一页，缺省使用浏览器返回 */
  onBack?: () => void;
}

/** 登录页：只负责表单 UI，提交交给 onLogin */
function Login({ onLogin, onBack }: LoginPageProps) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const canSubmit = username.trim().length > 0 && password.length > 0;

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    navigate(-1);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onLogin?.({ username: username.trim(), password });
  };

  return (
    <div className="login-page">
      <header className="login-header">
        <button type="button" className="icon-button" onClick={handleBack} aria-label="返回">
          <Icon name="chevron-left" size={22} />
        </button>
      </header>

      <main className="login-main">
        <div className="login-brand">
          <span className="login-logo" aria-hidden="true">
            <Icon name="atom" size={36} />
          </span>
          <h1 className="login-title">Oh-My-Agent</h1>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label className="login-label" htmlFor="login-username">
              用户名
            </label>
            <input
              id="login-username"
              className="login-input"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="请输入用户名"
              autoComplete="username"
            />
          </div>

          <div className="login-field">
            <label className="login-label" htmlFor="login-password">
              密码
            </label>
            <input
              id="login-password"
              type="password"
              className="login-input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="请输入密码"
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="login-submit" disabled={!canSubmit}>
            登录
          </button>
        </form>
      </main>
    </div>
  );
}

export default Login;
