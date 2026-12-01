import { useEffect } from 'react';
import { CloseIcon, SettingsIcon } from './icons';
import './ChatSidebar.css';

/** 会话摘要，字段后续与会话接口对齐 */
export interface ConversationItem {
  id: string;
  title: string;
}

/** 按时间分组的会话列表 */
export interface ConversationGroup {
  label: string;
  items: ConversationItem[];
}

export interface ChatSidebarProps {
  /** 是否展开 */
  open: boolean;
  /** 会话分组，缺省使用占位数据 */
  groups?: ConversationGroup[];
  /** 当前选中会话 id */
  activeId?: string;
  /** 底部展示的用户名 */
  userName?: string;
  onClose?: () => void;
  onSelect?: (id: string) => void;
  onOpenSettings?: () => void;
}

/** 占位会话数据，接入会话接口后删除 */
const DEMO_GROUPS: ConversationGroup[] = [
  {
    label: '今天',
    items: [
      { id: 'demo-1', title: '如何优化项目结构' },
      { id: 'demo-2', title: 'SSE 流式输出的实现细节' },
      { id: 'demo-3', title: 'Tauri 打包问题排查' },
    ],
  },
  {
    label: '七天前',
    items: [
      { id: 'demo-4', title: 'React 19 新特性整理' },
      { id: 'demo-5', title: '数据库表结构讨论' },
    ],
  },
  {
    label: '更早',
    items: [{ id: 'demo-6', title: '快速排序算法讲解' }],
  },
];

/** 历史对话侧栏：从左侧滑出，覆盖部分做高斯模糊 */
function ChatSidebar({
  open,
  groups = DEMO_GROUPS,
  activeId,
  userName = '用户ID',
  onClose,
  onSelect,
  onOpenSettings,
}: ChatSidebarProps) {
  // 支持 Esc 关闭
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const handleSelect = (id: string) => {
    onSelect?.(id);
    onClose?.();
  };

  return (
    <div className={`sidebar-layer ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <div className="sidebar-backdrop" onClick={onClose} />
      <aside className="sidebar" inert={!open} aria-label="历史对话">
        <div className="sidebar-head">
          <span className="sidebar-brand">Oh-My-Agent</span>
          <button
            type="button"
            className="icon-button sidebar-close"
            onClick={onClose}
            aria-label="关闭历史对话"
          >
            <CloseIcon />
          </button>
        </div>

        <nav className="sidebar-scroll">
          {groups.map((group) => (
            <section className="sidebar-group" key={group.label}>
              <h2 className="sidebar-group-title">{group.label}</h2>
              <ul>
                {group.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`sidebar-item ${activeId === item.id ? 'is-active' : ''}`}
                      onClick={() => handleSelect(item.id)}
                    >
                      <span className="sidebar-item-title">{item.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>

        <div className="sidebar-user">
          <span className="sidebar-avatar" aria-hidden="true">
            {userName.slice(0, 1)}
          </span>
          <span className="sidebar-username">{userName}</span>
          <button
            type="button"
            className="icon-button sidebar-settings"
            onClick={onOpenSettings}
            aria-label="打开设置"
          >
            <SettingsIcon />
          </button>
        </div>
      </aside>
    </div>
  );
}

export default ChatSidebar;
