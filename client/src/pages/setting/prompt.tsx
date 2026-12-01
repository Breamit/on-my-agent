import { useNavigate } from 'react-router-dom';
import SubPage from '../../components/SubPage';
import { Icon } from '../../components/icons';
import type { PromptVO } from '../../types';
import './subpages.css';

/** 占位数据，接入提示词接口后删除 */
const DEMO_PROMPTS: PromptVO[] = [
  {
    id: 1,
    name: '通用助手',
    prompt: '',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 2,
    name: '代码审查',
    prompt: '',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

/** 我的提示词列表 */
function SettingPrompt() {
  const navigate = useNavigate();

  return (
    <SubPage title="我的提示词" bodyClassName="settings-content">
      <button
        type="button"
        className="settings-primary-button"
        onClick={() => navigate('/setting/prompt/modify?mode=new')}
      >
        <Icon name="plus" size={18} />
        添加提示词
      </button>

      {DEMO_PROMPTS.length > 0 ? (
        <div className="item-list">
          {DEMO_PROMPTS.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              className="item-card"
              onClick={() => navigate(`/setting/prompt/modify?mode=change&id=${prompt.id}`)}
            >
              <span className="item-card-main">
                <span className="item-card-title">{prompt.name}</span>
              </span>
              <Icon name="chevron-right" size={18} className="item-card-arrow" />
            </button>
          ))}
        </div>
      ) : (
        <p className="empty-hint">还没有提示词</p>
      )}
    </SubPage>
  );
}

export default SettingPrompt;
