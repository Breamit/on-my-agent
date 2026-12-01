import { useNavigate } from 'react-router-dom';
import { ChevronLeftIcon, ChevronRightIcon } from '../../components/icons';
import './style.css';

/** 设置项占位结构，后续接入真实配置入口 */
interface SettingRow {
  id: string;
  label: string;
  value?: string;
}

/** 占位设置项，接入配置接口后替换 */
const PLACEHOLDER_ROWS: SettingRow[] = [
  { id: 'model', label: '模型配置', value: '未配置' },
  { id: 'prompt', label: '系统提示词' },
  { id: 'about', label: '关于', value: 'v0.1.0' },
];

/** 页面预留接口，后续由上层传入项目信息与返回逻辑 */
export interface SettingPageProps {
  /** 当前项目名称 */
  projectName?: string;
  onBack?: () => void;
}

/** 设置页 */
function Setting({ projectName = '默认项目', onBack }: SettingPageProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    navigate('/');
  };

  return (
    <div className="setting-page">
      <header className="setting-header">
        <button type="button" className="icon-button" onClick={handleBack} aria-label="返回">
          <ChevronLeftIcon />
        </button>
        <h1 className="setting-title">设置</h1>
        <span aria-hidden="true" />
      </header>

      <main className="setting-body">
        <section className="setting-group">
          <div className="setting-row">
            <span className="setting-row-label">项目</span>
            <span className="setting-row-value">
              {projectName}
              <ChevronRightIcon />
            </span>
          </div>
        </section>

        <section className="setting-group">
          {PLACEHOLDER_ROWS.map((row) => (
            <div className="setting-row" key={row.id}>
              <span className="setting-row-label">{row.label}</span>
              <span className="setting-row-value">
                {row.value}
                <ChevronRightIcon />
              </span>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

export default Setting;
