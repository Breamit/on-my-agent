import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import ChatSidebar from '../../components/ChatSidebar';
import { MenuIcon, PlusIcon, SendIcon, SettingsIcon } from '../../components/icons';
import './style.css';

/** 消息结构，字段后续与后端消息模型对齐 */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

/** 页面预留接口，接入业务时由上层传入数据与回调 */
export interface HomePageProps {
  title?: string;
  messages?: ChatMessage[];
  isSending?: boolean;
  onSend?: (content: string) => void;
}

/** 占位消息，接入会话接口后删除 */
const DEMO_MESSAGES: ChatMessage[] = [
  {
    id: 'demo-m1',
    role: 'user',
    content: '帮我梳理一下今天的开发任务，按优先级排一下。',
  },
  {
    id: 'demo-m2',
    role: 'assistant',
    content: '好的，先列出待办项，再按紧急程度和依赖关系排序。你可以把今天的任务发给我。',
  },
  {
    id: 'demo-m3',
    role: 'user',
    content: '接口联调、补 UI 细节、写同步逻辑。',
  },
  {
    id: 'demo-m4',
    role: 'assistant',
    content:
      '建议顺序：1. 先补 UI 细节，改动小、能快速验证；2. 接口联调，需要和同事确认时间；3. 同步逻辑放最后，改动面较大。',
  },
];

/** 首页：对话主界面 */
function Home({
  title = '当前对话标题',
  messages = DEMO_MESSAGES,
  isSending = false,
  onSend,
}: HomePageProps) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 消息变化后滚动到底部
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const canSend = draft.trim().length > 0 && !isSending;

  /** 输入框随内容高度自适应，最多 120px */
  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  const handleDraftChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(event.target.value);
    resizeTextarea();
  };

  const handleSend = () => {
    const content = draft.trim();
    if (!content || isSending) return;
    onSend?.(content);
    setDraft('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // 输入法组合输入时不触发发送
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-page">
      <header className="chat-header">
        <button
          type="button"
          className="icon-button"
          onClick={() => setSidebarOpen(true)}
          aria-label="打开历史对话"
        >
          <MenuIcon />
        </button>
        <h1 className="chat-title" title={title}>
          {title}
        </h1>
        <button
          type="button"
          className="icon-button"
          onClick={() => navigate('/setting')}
          aria-label="打开设置"
        >
          <SettingsIcon />
        </button>
      </header>

      <main className="chat-messages" ref={listRef}>
        {messages.length === 0 ? (
          <div className="chat-empty">
            <p className="chat-empty-title">Oh-My-Agent</p>
            <p className="chat-empty-tip">有什么可以帮你？</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`message ${message.role === 'user' ? 'is-user' : 'is-assistant'}`}
            >
              <div className="message-bubble">{message.content}</div>
            </div>
          ))
        )}
      </main>

      <footer className="chat-composer">
        <div className="composer-box">
          <button type="button" className="icon-button composer-icon" aria-label="添加附件">
            <PlusIcon />
          </button>
          <textarea
            ref={textareaRef}
            className="composer-input"
            rows={1}
            value={draft}
            placeholder="输入消息"
            aria-label="消息输入框"
            onChange={handleDraftChange}
            onKeyDown={handleKeyDown}
          />
          <button
            type="button"
            className="composer-send"
            onClick={handleSend}
            disabled={!canSend}
            aria-label="发送"
          >
            <SendIcon />
          </button>
        </div>
      </footer>

      <ChatSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenSettings={() => {
          setSidebarOpen(false);
          navigate('/setting');
        }}
      />
    </div>
  );
}

export default Home;
