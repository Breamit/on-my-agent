import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Streamdown } from 'streamdown';
import { code } from '@streamdown/code';
import { createMathPlugin } from '@streamdown/math';
import { cjk } from '@streamdown/cjk';
import { Icon } from './icons';
import 'streamdown/styles.css';
import 'katex/dist/katex.min.css';
import './ChatMessage.css';

/** 消息角色 */
export type ChatRole = 'user' | 'assistant';

/** 消息数据，字段后续与后端消息模型对齐 */
export interface ChatMessageData {
  id: string;
  role: ChatRole;
  content: string;
}

export interface ChatMessageProps {
  message: ChatMessageData;
  /** 是否正在流式输出，后续接入 SSE 时传入 */
  isStreaming?: boolean;
  /** 消息操作回调，业务接入前都是可选的 */
  onCopy?: (message: ChatMessageData) => void;
  onRegenerate?: (message: ChatMessageData) => void;
  onFollowUp?: (message: ChatMessageData) => void;
}

/** 数学插件：开启 $...$ 行内公式，块级公式用 $$...$$ */
const math = createMathPlugin({ singleDollarTextMath: true });

/** Markdown 插件：代码高亮、数学公式、中文排版 */
const MARKDOWN_PLUGINS = { code, math, cjk };

/** 长按多久弹出操作菜单 */
const LONG_PRESS_DELAY = 500;

/** 复制文本，剪贴板不可用时退回旧接口 */
async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
  }
}

/** 单条对话消息：用户消息保留纯文本，助手消息用 Streamdown 渲染 Markdown */
function ChatMessage({
  message,
  isStreaming = false,
  onCopy,
  onRegenerate,
  onFollowUp,
}: ChatMessageProps) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const pressStartRef = useRef<{ x: number; y: number } | null>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // 卸载时清理计时器
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) window.clearTimeout(longPressTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // 操作菜单打开时支持 Esc 关闭
  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const handleCopy = () => {
    void copyText(message.content);
    onCopy?.(message);
    setCopied(true);
    setMenuOpen(false);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1500);
  };

  const handleRegenerate = () => {
    setMenuOpen(false);
    onRegenerate?.(message);
  };

  const handleFollowUp = () => {
    setMenuOpen(false);
    onFollowUp?.(message);
  };

  // 移动端长按打开菜单，桌面端用右键
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return;
    pressStartRef.current = { x: event.clientX, y: event.clientY };
    clearLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      setMenuOpen(true);
    }, LONG_PRESS_DELAY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = pressStartRef.current;
    if (!start) return;
    if (Math.abs(event.clientX - start.x) > 10 || Math.abs(event.clientY - start.y) > 10) {
      pressStartRef.current = null;
      clearLongPress();
    }
  };

  const handlePointerEnd = () => {
    pressStartRef.current = null;
    clearLongPress();
  };

  const handleContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    setMenuOpen(true);
  };

  return (
    <div className={`message ${isUser ? 'is-user' : 'is-assistant'}`}>
      <div className="message-body">
        <div
          className="message-bubble"
          onPointerDown={isUser ? undefined : handlePointerDown}
          onPointerMove={isUser ? undefined : handlePointerMove}
          onPointerUp={isUser ? undefined : handlePointerEnd}
          onPointerCancel={isUser ? undefined : handlePointerEnd}
          onPointerLeave={isUser ? undefined : handlePointerEnd}
          onContextMenu={isUser ? undefined : handleContextMenu}
        >
          {isUser ? (
            <p className="message-plain">{message.content}</p>
          ) : (
            <Streamdown
              className="message-markdown"
              plugins={MARKDOWN_PLUGINS}
              isAnimating={isStreaming}
            >
              {message.content}
            </Streamdown>
          )}
        </div>

        {!isUser && (
          <div className="message-actions">
            <button type="button" className="message-action" onClick={handleCopy}>
              <Icon name="copy" size={16} />
              <span>{copied ? '已复制' : '复制'}</span>
            </button>
            <button type="button" className="message-action" onClick={handleRegenerate}>
              <Icon name="regenerate" size={16} />
              <span>重新生成</span>
            </button>
            <button type="button" className="message-action" onClick={handleFollowUp}>
              <Icon name="follow-up" size={16} />
              <span>追问</span>
            </button>
          </div>
        )}
      </div>

      {!isUser &&
        createPortal(
          <div
            className={`message-menu-layer ${menuOpen ? 'is-open' : ''}`}
            aria-hidden={!menuOpen}
          >
            <div className="message-menu-backdrop" onClick={() => setMenuOpen(false)} />
            <div className="message-menu" role="menu" aria-label="消息操作" inert={!menuOpen}>
              <button type="button" className="message-menu-item" onClick={handleCopy}>
                <span className="message-menu-icon">
                  <Icon name="copy" size={22} />
                </span>
                <span className="message-menu-label">{copied ? '已复制' : '复制'}</span>
              </button>
              <button type="button" className="message-menu-item" onClick={handleRegenerate}>
                <span className="message-menu-icon">
                  <Icon name="regenerate" size={22} />
                </span>
                <span className="message-menu-label">重新生成</span>
              </button>
              <button type="button" className="message-menu-item" onClick={handleFollowUp}>
                <span className="message-menu-icon">
                  <Icon name="follow-up" size={22} />
                </span>
                <span className="message-menu-label">追问</span>
              </button>
              <button
                type="button"
                className="message-menu-cancel"
                onClick={() => setMenuOpen(false)}
              >
                取消
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default ChatMessage;
