import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SubPage from '../../components/SubPage';
import { Icon } from '../../components/icons';
import { hasJwtToken } from '../../services/auth';
import { listPrompts } from '../../services/prompt';
import type { PromptVO } from '../../types';
import './subpages.css';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '加载失败';
}

/** 列表里展示的提示词内容摘要 */
function promptExcerpt(prompt: string): string {
  const text = prompt.replace(/\s+/g, ' ').trim();
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
}

/** 我的提示词列表：提示词由平台维护，用户端只读 */
function SettingPrompt() {
  const navigate = useNavigate();
  const loggedIn = hasJwtToken();
  const [prompts, setPrompts] = useState<PromptVO[]>([]);
  const [loading, setLoading] = useState(loggedIn);
  const [error, setError] = useState('');

  const loadPrompts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const page = await listPrompts(1, 100);
      setPrompts(page.items);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    void loadPrompts();
  }, [loggedIn, loadPrompts]);

  const goLogin = () => {
    navigate('/login', { state: { from: '/setting/prompt' } });
  };

  let content;
  if (!loggedIn) {
    content = (
      <div className="settings-card">
        <button type="button" className="auth-row" onClick={goLogin}>
          登录后查看提示词
        </button>
      </div>
    );
  } else if (loading) {
    content = <p className="empty-hint">加载中...</p>;
  } else if (error) {
    content = (
      <>
        <p className="form-error">{error}</p>
        <button type="button" className="settings-secondary-button" onClick={loadPrompts}>
          重试
        </button>
      </>
    );
  } else if (prompts.length === 0) {
    content = <p className="empty-hint">还没有提示词</p>;
  } else {
    content = (
      <div className="item-list">
        {prompts.map((prompt) => (
          <button
            key={prompt.id}
            type="button"
            className="item-card"
            onClick={() =>
              navigate(`/setting/prompt/detail?id=${encodeURIComponent(prompt.id)}`)
            }
          >
            <span className="item-card-main">
              <span className="item-card-title">{prompt.name}</span>
              <span className="item-card-subtitle">{promptExcerpt(prompt.prompt)}</span>
            </span>
            {prompt.id === 0 && <span className="item-tag">默认</span>}
            <Icon name="chevron-right" size={18} className="item-card-arrow" />
          </button>
        ))}
      </div>
    );
  }

  return (
    <SubPage title="我的提示词" bodyClassName="settings-content">
      {content}
    </SubPage>
  );
}

export default SettingPrompt;
