import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/icons';
import { clearJwtToken, setJwtToken, setStoredUser } from '../../services/auth';
import { getCurrentUser, login } from '../../services/user';
import './style.css';

/**
 * 登录页。
 * 表单状态和提交入口放在页面里，网络请求和 token 存取放到 services 层。
 */
function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = username.trim().length > 0 && password.length > 0 && !submitting;

  const handleBack = () => {
    navigate(-1);
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    const trimmedUsername = username.trim();
    setSubmitting(true);
    setError('');

    try {
      const token = await login({ username: trimmedUsername, password });
      setJwtToken(token);

      // 登录成功后同步用户信息，包含用户 ID
      try {
        const user = await getCurrentUser();
        setStoredUser({
          id: user.id,
          username: user.username,
          nickname: user.nickname || user.username,
        });
      } catch (err) {
        // 用户信息没拿到就不算登录完成，避免只存了一半状态
        clearJwtToken();
        throw err;
      }

      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? '/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setSubmitting(false);
    }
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

          {error && <p className="login-error">{error}</p>}

          <button type="submit" className="login-submit" disabled={!canSubmit}>
            {submitting ? '登录中...' : '登录'}
          </button>
        </form>
      </main>
    </div>
  );
}

export default Login;
