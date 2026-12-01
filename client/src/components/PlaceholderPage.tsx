import { Icon } from './icons';
import type { IconName } from './icons';
import SubPage from './SubPage';
import './PlaceholderPage.css';

export interface PlaceholderPageProps {
  /** 页面标题 */
  title: string;
  /** 中间占位图标 */
  icon: IconName;
  /** 占位提示 */
  tip?: string;
  /** 返回目标路由，默认首页 */
  backTo?: string;
  onBack?: () => void;
}

/** 子页面占位骨架：顶部返回 + 居中提示 */
function PlaceholderPage({
  title,
  icon,
  tip = '功能待实现',
  backTo = '/',
  onBack,
}: PlaceholderPageProps) {
  return (
    <SubPage title={title} backTo={backTo} onBack={onBack}>
      <div className="placeholder-content">
        <span className="placeholder-icon">
          <Icon name={icon} size={40} />
        </span>
        <p className="placeholder-name">{title}</p>
        <p className="placeholder-tip">{tip}</p>
      </div>
    </SubPage>
  );
}

export default PlaceholderPage;
