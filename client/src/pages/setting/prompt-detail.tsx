import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import SubPage from '../../components/SubPage';
import { hasJwtToken } from '../../services/auth';
import { listPrompts } from '../../services/prompt';
import type { PromptVO } from '../../types';
import './subpages.css';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '加载失败';
}

/** 提示词详情：平台维护的内容，用户端只读 */
function PromptDetail() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const promptId = Number(searchParams.get('id'));
  const loggedIn = hasJwtToken();

  const [loading, setLoading] = useState(loggedIn);
  const [error, setError] = useState('');
  const [prompt, setPrompt] = useState<PromptVO | null>(null);

  // 没有详情接口，从列表里按 id 取提示词
  useEffect(() => {
    if (!loggedIn) {
      setLoading(false);
      return;
    }
    if (!Number.isInteger(promptId) || promptId < 0) {
      setError('缺少提示词 ID');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    listPrompts(1, 100)
      .then((page) => {
        if (cancelled) return;
        const item = page.items.find((entry) => entry.id === promptId);
        if (!item) {
          setError('提示词不存在或已删除');
          return;
        }
        setPrompt(item);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loggedIn, promptId]);

  let content;
  if (!loggedIn) {
    content = (
      <div className="settings-card">
        <button
          type="button"
          className="auth-row"
          onClick={() => navigate('/login', { state: { from: '/setting/prompt' } })}
        >
          登录后查看提示词
        </button>
      </div>
    );
  } else if (loading) {
    content = <p className="empty-hint">加载中...</p>;
  } else if (error) {
    content = <p className="form-error">{error}</p>;
  } else if (prompt) {
    content = (
      <>
        <div className="settings-card">
          <div className="info-row">
            <span className="info-row-label">名称</span>
            <span className="info-row-value">{prompt.name}</span>
          </div>
          {prompt.id === 0 && (
            <div className="info-row">
              <span className="info-row-label">类型</span>
              <span className="info-row-value">默认提示词</span>
            </div>
          )}
        </div>

        <div className="settings-card prompt-detail-card">
          <p className="data-path-label">提示词内容</p>
          <p className="prompt-detail-content">{prompt.prompt}</p>
        </div>
      </>
    );
  }

  return (
    <SubPage title="提示词详情" backTo="/setting/prompt" bodyClassName="settings-content">
      {content}
    </SubPage>
  );
}

export default PromptDetail;
