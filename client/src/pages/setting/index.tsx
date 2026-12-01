import { useNavigate } from 'react-router-dom';
import SubPage from '../../components/SubPage';
import { Icon } from '../../components/icons';
import { SETTING_GROUPS } from './sections';
import './style.css';

/** 页面预留接口，后续由上层传入返回逻辑 */
export interface SettingPageProps {
  onBack?: () => void;
}

/** 设置页：一级菜单，点击进入 /setting/:section */
function Setting({ onBack }: SettingPageProps) {
  const navigate = useNavigate();

  return (
    <SubPage title="设置" backTo="/" onBack={onBack} bodyClassName="setting-body">
      {SETTING_GROUPS.map((group, index) => (
        <section className="setting-group" key={index}>
          {group.map((item) => (
            <button
              type="button"
              className="setting-row"
              key={item.section}
              onClick={() => navigate(`/setting/${item.section}`)}
            >
              <span className="setting-row-icon">
                <Icon name={item.icon} size={20} />
              </span>
              <span className="setting-row-label">{item.title}</span>
              <Icon name="chevron-right" size={18} className="setting-row-arrow" />
            </button>
          ))}
        </section>
      ))}
    </SubPage>
  );
}

export default Setting;
