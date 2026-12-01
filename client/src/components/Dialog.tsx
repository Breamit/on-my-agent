import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './Dialog.css';

export interface DialogProps {
  open: boolean;
  title: string;
  onClose?: () => void;
  /** 提交中可设为 false，禁止点遮罩和 Esc 关闭 */
  dismissible?: boolean;
  children: ReactNode;
  footer: ReactNode;
}

/** 通用模态框：遮罩 + 居中卡片，内容和底部按钮由调用方传入 */
function Dialog({ open, title, onClose, dismissible = true, children, footer }: DialogProps) {
  useEffect(() => {
    if (!open || !dismissible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, dismissible, onClose]);

  return createPortal(
    <div className={`dialog-layer ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <div className="dialog-backdrop" onClick={dismissible ? onClose : undefined} />
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} inert={!open}>
        <h2 className="dialog-title">{title}</h2>
        <div className="dialog-content">{children}</div>
        <div className="dialog-footer">{footer}</div>
      </div>
    </div>,
    document.body,
  );
}

export default Dialog;
