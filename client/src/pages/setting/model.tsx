import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SubPage from '../../components/SubPage';
import { Icon } from '../../components/icons';
import { hasJwtToken } from '../../services/auth';
import { listModels } from '../../services/model';
import type { ModelVO } from '../../types';
import './subpages.css';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '加载失败';
}

/** 模型配置列表 */
function SettingModel() {
  const navigate = useNavigate();
  const loggedIn = hasJwtToken();
  const [models, setModels] = useState<ModelVO[]>([]);
  const [loading, setLoading] = useState(loggedIn);
  const [error, setError] = useState('');

  /** 拉取全部配置（含停用项），设置页需要看到真实状态 */
  const loadModels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setModels(await listModels(false));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    void loadModels();
  }, [loggedIn, loadModels]);

  const goLogin = () => {
    navigate('/login', { state: { from: '/setting/model' } });
  };

  let content;
  if (!loggedIn) {
    content = (
      <div className="settings-card">
        <button type="button" className="auth-row" onClick={goLogin}>
          登录后管理模型配置
        </button>
      </div>
    );
  } else if (loading) {
    content = <p className="empty-hint">加载中...</p>;
  } else if (error) {
    content = (
      <>
        <p className="form-error">{error}</p>
        <button type="button" className="settings-secondary-button" onClick={loadModels}>
          重试
        </button>
      </>
    );
  } else if (models.length === 0) {
    content = <p className="empty-hint">还没有模型配置</p>;
  } else {
    content = (
      <div className="item-list">
        {models.map((model) => (
          <button
            key={model.id}
            type="button"
            className="item-card"
            onClick={() =>
              navigate(
                `/setting/model/modify?mode=change&id=${encodeURIComponent(model.id)}`,
              )
            }
          >
            <span className="item-card-main">
              <span className="item-card-title">{model.display_name}</span>
              <span className="item-card-subtitle">
                {model.provider} · {model.model_name}
              </span>
            </span>
            {model.is_default && <span className="item-tag">默认</span>}
            {!model.is_active && <span className="item-tag is-muted">已停用</span>}
            <Icon name="chevron-right" size={18} className="item-card-arrow" />
          </button>
        ))}
      </div>
    );
  }

  return (
    <SubPage title="模型配置" bodyClassName="settings-content">
      {loggedIn && (
        <button
          type="button"
          className="settings-primary-button"
          onClick={() => navigate('/setting/model/modify?mode=new')}
        >
          <Icon name="plus" size={18} />
          添加模型配置
        </button>
      )}

      {content}
    </SubPage>
  );
}

export default SettingModel;
