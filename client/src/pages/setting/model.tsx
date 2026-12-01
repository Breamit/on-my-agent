import { useNavigate } from 'react-router-dom';
import SubPage from '../../components/SubPage';
import { Icon } from '../../components/icons';
import type { ModelVO } from '../../types';
import './subpages.css';

/** 占位数据，接入模型配置接口后删除 */
const DEMO_MODELS: ModelVO[] = [
  {
    id: 'demo-model-1',
    display_name: 'DeepSeek 官方',
    provider: 'deepseek',
    model_name: 'deepseek-chat',
    base_url: 'https://api.deepseek.com/v1',
    context_window: 128000,
    max_output_tokens: 4096,
    masked_key: 'sk-****abcd',
    is_default: true,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'demo-model-2',
    display_name: '本地 Ollama',
    provider: 'ollama',
    model_name: 'qwen3',
    base_url: 'http://127.0.0.1:11434/v1',
    context_window: 32768,
    max_output_tokens: 4096,
    masked_key: 'sk-****wxyz',
    is_default: false,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

interface ProviderBadgeProps {
  provider: string;
  /** 预留：后续传 provider 图标地址 */
  iconUrl?: string;
}

/** provider 展示：暂时显示文本，后续可替换为图片 */
function ProviderBadge({ provider }: ProviderBadgeProps) {
  return <span className="item-card-subtitle">{provider}</span>;
}

/** 模型配置列表 */
function SettingModel() {
  const navigate = useNavigate();

  return (
    <SubPage title="模型配置" bodyClassName="settings-content">
      <button
        type="button"
        className="settings-primary-button"
        onClick={() => navigate('/setting/model/modify?mode=new')}
      >
        <Icon name="plus" size={18} />
        添加模型配置
      </button>

      {DEMO_MODELS.length > 0 ? (
        <div className="item-list">
          {DEMO_MODELS.map((model) => (
            <button
              key={model.id}
              type="button"
              className="item-card"
              onClick={() => navigate(`/setting/model/modify?mode=change&id=${model.id}`)}
            >
              <span className="item-card-main">
                <span className="item-card-title">{model.display_name}</span>
                <ProviderBadge provider={model.provider} />
              </span>
              <Icon name="chevron-right" size={18} className="item-card-arrow" />
            </button>
          ))}
        </div>
      ) : (
        <p className="empty-hint">还没有模型配置</p>
      )}
    </SubPage>
  );
}

export default SettingModel;
