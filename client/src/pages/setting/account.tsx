import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Dialog from '../../components/Dialog';
import SubPage from '../../components/SubPage';
import { Icon } from '../../components/icons';
import {
  clearJwtToken,
  clearStoredUser,
  getStoredUser,
  hasJwtToken,
  setStoredUser,
} from '../../services/auth';
import { getCurrentUser } from '../../services/user';
import { DEMO_ACCOUNT, updateNickname, updatePassword } from './accountService';
import './subpages.css';

type EditMode = 'nickname' | 'password' | null;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '保存失败';
}

/** 账号管理：用户名只读，昵称和密码点击弹窗修改 */
function SettingAccount() {
  const navigate = useNavigate();
  const [account, setAccount] = useState(() => {
    const stored = getStoredUser();
    return stored
      ? {
          ...DEMO_ACCOUNT,
          id: stored.id,
          username: stored.username,
          nickname: stored.nickname,
        }
      : DEMO_ACCOUNT;
  });
  const [loggedIn, setLoggedIn] = useState(hasJwtToken);
  const [editMode, setEditMode] = useState<EditMode>(null);
  const [nickname, setNickname] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // 已登录时同步一次服务端用户信息
  useEffect(() => {
    if (!loggedIn) return;
    let cancelled = false;

    getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        const nickname = user.nickname || user.username;
        setAccount({ ...user, nickname });
        setStoredUser({ id: user.id, username: user.username, nickname });
      })
      .catch(() => {
        if (cancelled) return;
        // token 失效时拦截器已经清除，这里同步按钮状态
        if (!hasJwtToken()) {
          setLoggedIn(false);
          setAccount(DEMO_ACCOUNT);
          clearStoredUser();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loggedIn]);

  /** 登录 / 退出登录：以本地 jwt-token 是否存在为准 */
  const handleAuthAction = () => {
    if (loggedIn) {
      clearJwtToken();
      clearStoredUser();
      setAccount(DEMO_ACCOUNT);
      setLoggedIn(false);
      return;
    }
    navigate('/login', { state: { from: '/setting/account' } });
  };

  const closeDialog = () => {
    if (submitting) return;
    setEditMode(null);
  };

  const openNickname = () => {
    setNickname(account.nickname);
    setError('');
    setEditMode('nickname');
  };

  const openPassword = () => {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    setEditMode('password');
  };

  /** 昵称提交：页面只收集数据，校验和请求交给 accountService */
  const handleNicknameSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const user = await updateNickname({ userId: account.id, nickname });
      const nextNickname = user.nickname || nickname.trim();
      setAccount((prev) => ({ ...prev, ...user, nickname: nextNickname }));
      setStoredUser({ id: user.id, username: user.username, nickname: nextNickname });
      setEditMode(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  /** 密码提交：三个输入框的数据组合后一次性交给 accountService */
  const handlePasswordSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await updatePassword({ userId: account.id, oldPassword, newPassword, confirmPassword });
      setEditMode(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SubPage title="账号管理" bodyClassName="settings-content">
      <div className="settings-card">
        <div className="info-row">
          <span className="info-row-label">用户名</span>
          <span className="info-row-value">{account.username}</span>
        </div>
        <button type="button" className="action-row" onClick={openNickname}>
          <span className="action-row-label">昵称</span>
          <span className="action-row-value">{account.nickname}</span>
          <Icon name="chevron-right" size={18} className="action-row-arrow" />
        </button>
        <button type="button" className="action-row" onClick={openPassword}>
          <span className="action-row-label">密码</span>
          <span className="action-row-value">**********</span>
          <Icon name="chevron-right" size={18} className="action-row-arrow" />
        </button>
      </div>

      <div className="settings-card">
        <button
          type="button"
          className={`auth-row ${loggedIn ? 'is-danger' : ''}`}
          onClick={handleAuthAction}
        >
          {loggedIn ? '退出登录' : '登录'}
        </button>
      </div>

      <Dialog
        open={editMode === 'nickname'}
        title="修改昵称"
        onClose={closeDialog}
        dismissible={!submitting}
        footer={
          <div className="dialog-actions">
            <button
              type="button"
              className="dialog-button"
              onClick={closeDialog}
              disabled={submitting}
            >
              取消
            </button>
            <button
              type="submit"
              form="nickname-form"
              className="dialog-button is-primary"
              disabled={submitting}
            >
              {submitting ? '保存中...' : '保存'}
            </button>
          </div>
        }
      >
        <form id="nickname-form" onSubmit={handleNicknameSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="nickname-input">
              昵称
            </label>
            <input
              id="nickname-input"
              className="form-input"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="请输入昵称"
            />
          </div>
          {error && <p className="form-error">{error}</p>}
        </form>
      </Dialog>

      <Dialog
        open={editMode === 'password'}
        title="修改密码"
        onClose={closeDialog}
        dismissible={!submitting}
        footer={
          <div className="dialog-actions">
            <button
              type="button"
              className="dialog-button"
              onClick={closeDialog}
              disabled={submitting}
            >
              取消
            </button>
            <button
              type="submit"
              form="password-form"
              className="dialog-button is-primary"
              disabled={submitting}
            >
              {submitting ? '保存中...' : '保存'}
            </button>
          </div>
        }
      >
        <form id="password-form" onSubmit={handlePasswordSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="old-password-input">
              原密码
            </label>
            <input
              id="old-password-input"
              type="password"
              className="form-input"
              value={oldPassword}
              onChange={(event) => setOldPassword(event.target.value)}
              placeholder="请输入原密码"
              autoComplete="current-password"
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="new-password-input">
              新密码
            </label>
            <input
              id="new-password-input"
              type="password"
              className="form-input"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="请输入新密码"
              autoComplete="new-password"
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="confirm-password-input">
              确认新密码
            </label>
            <input
              id="confirm-password-input"
              type="password"
              className="form-input"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="请再次输入新密码"
              autoComplete="new-password"
            />
          </div>
          {error && <p className="form-error">{error}</p>}
        </form>
      </Dialog>
    </SubPage>
  );
}

export default SettingAccount;
