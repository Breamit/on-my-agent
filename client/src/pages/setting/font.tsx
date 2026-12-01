import { useState } from 'react';
import SubPage from '../../components/SubPage';
import './subpages.css';

/** 与 theme.json 的 fontSize 配置对应 */
const FONT_TOKENS = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const;

/** 默认使用 md */
const DEFAULT_FONT_INDEX = 2;

/** 字体大小：上方预览，滑杆固定在底部 */
function SettingFont() {
  const [index, setIndex] = useState(DEFAULT_FONT_INDEX);
  const token = FONT_TOKENS[index];

  return (
    <SubPage title="字体大小" bodyClassName="font-page">
      <div className="font-preview">
        <p className="font-preview-text" style={{ fontSize: `var(--font-size-${token})` }}>
          这是一段预览文字，调整下方滑杆查看字体大小效果。
        </p>
      </div>

      <div className="font-control-bar">
        <input
          type="range"
          className="font-range"
          min={0}
          max={FONT_TOKENS.length - 1}
          step={1}
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
          aria-label="字体大小"
        />
        <div className="font-range-labels">
          <span>小</span>
          <span>大</span>
        </div>
      </div>
    </SubPage>
  );
}

export default SettingFont;
