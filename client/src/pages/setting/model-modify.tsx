import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Dialog from '../../components/Dialog';
import SubPage from '../../components/SubPage';
import { hasJwtToken } from '../../services/auth';
import { createModel, deleteModel, listModels, updateModel } from '../../services/model';
import './subpages.css';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败';
}

/** 把输入框里的数字转成正整数，非法时抛出可展示的错误 */
function parsePositiveInt(value: string, label: string): number {
  const parsed = Number(value.trim());
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label}需为正整数`);
  }
  return parsed;
}

/** 模型配置编辑页：mode=new 为新建，mode=change 为修改 */
function ModelModify() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isNew = searchParams.get('mode') !== 'change';
  const modelId = searchParams.get('id') ?? '';
  const loggedIn = hasJwtToken();

  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [provider, setProvider] = useState('custom');
  const [modelName, setModelName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [maskedKey, setMaskedKey] = useState('');
  const [contextWindow, setContextWindow] = useState('128000');
  const [maxOutputTokens, setMaxOutputTokens] = useState('4096');
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // 没有详情接口，编辑时从列表里按 id 取配置
  useEffect(() => {
    if (isNew || !loggedIn) {
      setLoading(false);
      return;
    }
    if (!modelId) {
      setLoadError('缺少模型配置 ID');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    listModels(false)
      .then((models) => {
        if (cancelled) return;
        const model = models.find((item) => item.id === modelId);
        if (!model) {
          setLoadError('模型配置不存在或已删除');
          return;
        }
        setDisplayName(model.display_name);
        setProvider(model.provider);
        setModelName(model.model_name);
        setBaseUrl(model.base_url ?? '');
        setContextWindow(String(model.context_window));
        setMaxOutputTokens(String(model.max_output_tokens));
        setIsDefault(model.is_default);
        setIsActive(model.is_active);
        setMaskedKey(model.masked_key);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isNew, loggedIn, modelId]);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError('');
    try {
      const displayNameValue = displayName.trim();
      if (!displayNameValue) throw new Error('请填写配置名称');

      const modelNameValue = modelName.trim();
      if (!modelNameValue) throw new Error('请填写模型名');

      const baseUrlValue = baseUrl.trim();
      if (!baseUrlValue) throw new Error('请填写接口地址');

      const apiKeyValue = apiKey.trim();
      if (isNew && !apiKeyValue) throw new Error('请填写 API KEY');

      const contextWindowValue = parsePositiveInt(contextWindow, '上下文窗口');
      const maxOutputTokensValue = parsePositiveInt(maxOutputTokens, '单次最大输出');

      if (isNew) {
        await createModel({
          display_name: displayNameValue,
          provider: provider.trim() || undefined,
          model_name: modelNameValue,
          base_url: baseUrlValue,
          api_key: apiKeyValue,
          context_window: contextWindowValue,
          max_output_tokens: maxOutputTokensValue,
          is_default: isDefault,
          is_active: isActive,
        });
      } else {
        await updateModel({
          id: modelId,
          display_name: displayNameValue,
          provider: provider.trim() || 'custom',
          model_name: modelNameValue,
          base_url: baseUrlValue,
          // 留空表示保持原 KEY
          ...(apiKeyValue ? { api_key: apiKeyValue } : {}),
          context_window: contextWindowValue,
          max_output_tokens: maxOutputTokensValue,
          is_default: isDefault,
          is_active: isActive,
        });
      }

      navigate('/setting/model', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setError('');
    try {
      await deleteModel(modelId);
      setDeleteOpen(false);
      navigate('/setting/model', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const closeDelete = () => {
    if (deleting) return;
    setDeleteOpen(false);
  };

  const title = isNew ? '添加模型配置' : '编辑模型配置';

  let content;
  if (!loggedIn) {
    content = (
      <div className="settings-card">
        <button
          type="button"
          className="auth-row"
          onClick={() => navigate('/login', { state: { from: '/setting/model' } })}
        >
          登录后管理模型配置
        </button>
      </div>
    );
  } else if (loading) {
    content = <p className="empty-hint">加载中...</p>;
  } else if (loadError) {
    content = <p className="form-error">{loadError}</p>;
  } else {
    content = (
      <form className="form-page" onSubmit={handleSubmit}>
        <div className="settings-card form-card">
          <div className="form-field">
            <label className="form-label" htmlFor="model-display-name">
              配置名称
            </label>
            <input
              id="model-display-name"
              className="form-input"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="如 DeepSeek 官方"
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="model-provider">
              提供方
            </label>
            <input
              id="model-provider"
              className="form-input"
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
              placeholder="custom，仅用于界面预填"
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="model-name">
              模型名
            </label>
            <input
              id="model-name"
              className="form-input"
              value={modelName}
              onChange={(event) => setModelName(event.target.value)}
              placeholder="如 deepseek-chat"
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="model-base-url">
              接口地址
            </label>
            <input
              id="model-base-url"
              className="form-input"
              value={baseUrl}
              onChange={(event) => setBaseUrl(event.target.value)}
              placeholder="如 https://api.deepseek.com/v1"
              autoComplete="off"
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="model-api-key">
              API KEY
            </label>
            <input
              id="model-api-key"
              type="password"
              className="form-input"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder={isNew ? '请输入 API KEY' : `${maskedKey}（留空保持不变）`}
              autoComplete="off"
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="model-context-window">
              上下文窗口
            </label>
            <input
              id="model-context-window"
              className="form-input"
              type="number"
              min={1}
              value={contextWindow}
              onChange={(event) => setContextWindow(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="model-max-output">
              单次最大输出
            </label>
            <input
              id="model-max-output"
              className="form-input"
              type="number"
              min={1}
              value={maxOutputTokens}
              onChange={(event) => setMaxOutputTokens(event.target.value)}
            />
          </div>

          <label className="form-switch-row" htmlFor="model-is-default">
            <span className="form-switch-label">设为默认模型</span>
            <input
              id="model-is-default"
              type="checkbox"
              className="form-switch"
              checked={isDefault}
              onChange={(event) => setIsDefault(event.target.checked)}
            />
          </label>

          <label className="form-switch-row" htmlFor="model-is-active">
            <span className="form-switch-label">启用</span>
            <input
              id="model-is-active"
              type="checkbox"
              className="form-switch"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
          </label>
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="form-actions">
          <button type="submit" className="settings-primary-button" disabled={saving}>
            {saving ? '保存中...' : '保存'}
          </button>
          {!isNew && (
            <button
              type="button"
              className="settings-danger-button"
              onClick={() => setDeleteOpen(true)}
              disabled={saving}
            >
              删除
            </button>
          )}
        </div>
      </form>
    );
  }

  return (
    <SubPage title={title} backTo="/setting/model" bodyClassName="settings-content">
      {content}

      <Dialog
        open={deleteOpen}
        title="删除模型配置"
        onClose={closeDelete}
        dismissible={!deleting}
        footer={
          <div className="dialog-actions">
            <button
              type="button"
              className="dialog-button"
              onClick={closeDelete}
              disabled={deleting}
            >
              取消
            </button>
            <button
              type="button"
              className="dialog-button is-danger"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? '删除中...' : '删除'}
            </button>
          </div>
        }
      >
        <p className="dialog-text">
          删除后，使用该配置的会话会回退到默认模型，且无法恢复。
        </p>
      </Dialog>
    </SubPage>
  );
}

export default ModelModify;
