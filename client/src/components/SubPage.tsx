import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from './icons';
import './SubPage.css';

export interface SubPageProps {
  /** 页面标题 */
  title: string;
  /** 返回目标路由，默认设置一级页 */
  backTo?: string;
  onBack?: () => void;
  /** 内容区附加类名 */
  bodyClassName?: string;
  children: ReactNode;
}

/** 二级页面骨架：顶部返回 + 标题 + 可滚动内容区 */
function SubPage({ title, backTo = '/setting', onBack, bodyClassName, children }: SubPageProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    navigate(backTo);
  };

  return (
    <div className="sub-page">
      <header className="sub-page-header">
        <button type="button" className="icon-button" onClick={handleBack} aria-label="返回">
          <Icon name="chevron-left" size={22} />
        </button>
        <h1 className="sub-page-title">{title}</h1>
        <span aria-hidden="true" />
      </header>
      <main className={bodyClassName ? `sub-page-body ${bodyClassName}` : 'sub-page-body'}>
        {children}
      </main>
    </div>
  );
}

export default SubPage;
