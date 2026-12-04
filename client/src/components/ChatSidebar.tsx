import { useEffect, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';
import './ChatSidebar.css';

/** 会话摘要 */
export interface ConversationItem {
  id: string;
  title: string;
  /** 是否置顶，用于切换菜单文案 */
  isPinned?: boolean;
}

/** 按时间分组的会话列表 */
export interface ConversationGroup {
  label: string;
  items: ConversationItem[];
}

/** 会话项操作 */
export type ConversationAction = 'delete' | 'rename' | 'pin';

export interface ChatSidebarProps {
  /** 是否展开 */
  open: boolean;
  /** 会话分组 */
  groups?: ConversationGroup[];
  /** 当前选中会话 id */
  activeId?: string;
  /** 底部展示的用户名 */
  userName?: string;
  onClose?: () => void;
  onSelect?: (id: string) => void;
  onOpenSettings?: () => void;
  /** 会话项操作回调（预留，业务接入前可选） */
  onItemAction?: (action: ConversationAction, id: string) => void;
}

/** 三个点菜单里的操作项 */
const ITEM_ACTIONS: Array<{ action: ConversationAction; label: string; danger?: boolean }> = [
  { action: 'pin', label: '置顶' },
  { action: 'rename', label: '重命名' },
  { action: 'delete', label: '删除', danger: true },
];

/** 菜单尺寸，用于贴边时收敛位置 */
const ITEM_MENU_WIDTH = 148;
const ITEM_MENU_HEIGHT = 140;

/** 历史对话侧栏：从左侧滑出，覆盖部分做高斯模糊 */
function ChatSidebar({
  open,
  groups = [],
  activeId,
  userName = '用户ID',
  onClose,
  onSelect,
  onOpenSettings,
  onItemAction,
}: ChatSidebarProps) {
  const [itemMenu, setItemMenu] = useState<{ id: string; left: number; top: number } | null>(null);

  // 支持 Esc 关闭：先关菜单，再关侧栏
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (itemMenu) {
        setItemMenu(null);
        return;
      }
      onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, itemMenu]);

  // 侧栏关闭时一并收起菜单
  useEffect(() => {
    if (!open) setItemMenu(null);
  }, [open]);

  const handleSelect = (id: string) => {
    onSelect?.(id);
    onClose?.();
  };

  /** 在三个点按钮下方弹出小菜单，并做视口边界收敛 */
  const openItemMenu = (event: ReactMouseEvent<HTMLButtonElement>, id: string) => {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    const left = Math.max(
      8,
      Math.min(window.innerWidth - ITEM_MENU_WIDTH - 8, rect.right - ITEM_MENU_WIDTH),
    );
    const top = Math.max(
      8,
      Math.min(window.innerHeight - ITEM_MENU_HEIGHT - 8, rect.bottom + 4),
    );
    setItemMenu({ id, left, top });
  };

  const handleItemAction = (action: ConversationAction) => {
    if (!itemMenu) return;
    onItemAction?.(action, itemMenu.id);
    setItemMenu(null);
  };

  /** 当前弹出菜单对应的会话，用于把「置顶」改成「取消置顶」 */
  const menuItem = itemMenu
    ? groups.flatMap((group) => group.items).find((item) => item.id === itemMenu.id)
    : undefined;
  const hasItems = groups.some((group) => group.items.length > 0);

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
            <Icon name="close" />
          </button>
        </div>

        <nav className="sidebar-scroll">
          {!hasItems && <p className="sidebar-empty">还没有会话</p>}
          {groups.map((group) => (
            <section className="sidebar-group" key={group.label}>
              <h2 className="sidebar-group-title">{group.label}</h2>
              <ul>
                {group.items.map((item) => (
                  <li key={item.id}>
                    <div className={`sidebar-item ${activeId === item.id ? 'is-active' : ''}`}>
                      <button
                        type="button"
                        className="sidebar-item-main"
                        onClick={() => handleSelect(item.id)}
                      >
                        <span className="sidebar-item-title">{item.title}</span>
                      </button>
                      <button
                        type="button"
                        className="sidebar-item-more"
                        onClick={(event) => openItemMenu(event, item.id)}
                        aria-label={`更多操作：${item.title}`}
                      >
                        <Icon name="more" size={18} />
                      </button>
                    </div>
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
            <Icon name="settings" size={20} />
          </button>
        </div>
      </aside>

      {itemMenu &&
        createPortal(
          <div className="sidebar-item-menu-layer">
            <div
              className="sidebar-item-menu-backdrop"
              onClick={() => setItemMenu(null)}
            />
            <div
              className="sidebar-item-menu"
              style={{ left: itemMenu.left, top: itemMenu.top }}
              role="menu"
              aria-label="会话操作"
            >
              {ITEM_ACTIONS.map((item) => {
                const label =
                  item.action === 'pin' && menuItem?.isPinned ? '取消置顶' : item.label;
                return (
                  <button
                    key={item.action}
                    type="button"
                    role="menuitem"
                    className={`sidebar-item-menu-action ${item.danger ? 'is-danger' : ''}`}
                    onClick={() => handleItemAction(item.action)}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default ChatSidebar;
