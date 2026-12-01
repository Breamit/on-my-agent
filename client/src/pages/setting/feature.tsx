import { useState } from 'react';
import SubPage from '../../components/SubPage';
import { Icon } from '../../components/icons';
import { getCurrentTheme, getThemes, setTheme } from '../../theme';
import './subpages.css';

/** 外观：根据 theme.json 的 themes 配置生成可选主题 */
function SettingFeature() {
  const [current, setCurrent] = useState(getCurrentTheme());
  const themes = getThemes();

  const handleSelect = (name: string) => {
    setTheme(name);
    setCurrent(name);
  };

  return (
    <SubPage title="外观" bodyClassName="settings-content">
      {themes.length > 0 ? (
        <div className="settings-card">
          {themes.map((theme) => (
            <button
              key={theme}
              type="button"
              className="theme-option"
              onClick={() => handleSelect(theme)}
              aria-pressed={current === theme}
            >
              <span className="theme-option-label">{theme}</span>
              {current === theme && (
                <Icon name="check" size={20} className="theme-option-check" />
              )}
            </button>
          ))}
        </div>
      ) : (
        <p className="empty-hint">暂无可选主题</p>
      )}
    </SubPage>
  );
}

export default SettingFeature;
