import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import ChatSidebar from '../../components/ChatSidebar';
import ChatMessage from '../../components/ChatMessage';
import type { ChatMessageData } from '../../components/ChatMessage';
import { Icon } from '../../components/icons';
import type { IconName } from '../../components/icons';
import {
  DEFAULT_TEMPERATURE,
  clearComposerState,
  loadComposerState,
  saveComposerState,
  takeComposerResult,
} from './composerState';
import type { ComposerAction, ComposerResult } from './composerState';
import './style.css';

/** 页面预留接口，接入业务时由上层传入数据与回调 */
export interface HomePageProps {
  title?: string;
  messages?: ChatMessageData[];
  isSending?: boolean;
  onSend?: (content: string) => void;
  /** 新建会话（预留，业务接入前可选） */
  onNewChat?: () => void;
  /** 消息操作回调（预留，业务接入前可选） */
  onCopy?: (message: ChatMessageData) => void;
  onRegenerate?: (message: ChatMessageData) => void;
  onFollowUp?: (message: ChatMessageData) => void;
  /** 子页面带回的结果（预留，拍照 / 工作区返回时触发） */
  onComposerResult?: (result: ComposerResult) => void;
  /** 自定义拍照入口，缺省跳转 /camera */
  onOpenCamera?: () => void;
  /** 自定义工作区入口，缺省跳转 /workspace */
  onOpenWorkspace?: () => void;
  /** 选择文件 / 选择图片的占位回调 */
  onPickFile?: () => void;
  onPickImage?: () => void;
}

/** 占位消息，接入会话接口后删除 */
const DEMO_MESSAGES: ChatMessageData[] = [
  {
    id: 'demo-m1',
    role: 'user',
    content: '帮我梳理一下今天的开发任务，按优先级排一下。',
  },
  {
    id: 'demo-m2',
    role: 'assistant',
    content: '## 好的，先列出待办项，再按紧急程度和依赖关系排序。\n你可以把今天的任务发给我。',
  },
  {
    id: 'demo-m3',
    role: 'user',
    content: '接口联调、补 UI 细节、写同步逻辑。',
  },
  {
    id: 'demo-m4',
    role: 'assistant',
    content: `建议顺序：1. 先补 UI 细节，改动小、能快速验证；2. 接口联调，需要和同事确认时间；3. 同步逻辑放最后，改动面较大。

行内公式：$E = mc^2$

\`\`\`ts
async function sync(): Promise<void> {
  const pending = await loadPendingMessages();
  await pushToServer(pending);
}
\`\`\`

块级公式：$$\\frac{a}{b} = c$$`,
  },
];

interface ComposerActionItem {
  action: ComposerAction;
  label: string;
  icon: IconName;
}

/** 加号面板里的操作项 */
const COMPOSER_ACTIONS: ComposerActionItem[] = [
  { action: 'camera', label: '拍照', icon: 'camera' },
  { action: 'file', label: '选择文件', icon: 'folder' },
  { action: 'image', label: '选择图片', icon: 'image' },
  { action: 'workspace', label: '打开工作区', icon: 'workspace' },
];

/** 强度档位，按滑杆值从低到高 */
const STRENGTH_LABELS = ['Low', 'Medium', 'High(recommend)', 'Extra High', 'Max'];

/** 把 #rrggbb / #rrggbbaa 解析成 RGB 分量 */
function parseHexColor(color: string): number[] | null {
  const hex = color.trim().replace(/^#/, '');
  if (hex.length !== 6 && hex.length !== 8) return null;
  const value = Number.parseInt(hex.slice(0, 6), 16);
  if (Number.isNaN(value)) return null;
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** 强度文字颜色：随滑杆位置在主题主色和警示色之间插值 */
function getStrengthColor(value: number): string {
  const rootStyle = getComputedStyle(document.documentElement);
  const from = parseHexColor(rootStyle.getPropertyValue('--color-primary'));
  const to = parseHexColor(rootStyle.getPropertyValue('--color-danger'));
  if (!from || !to) return 'var(--color-primary)';
  const mixed = from.map((channel, index) => Math.round(channel + (to[index] - channel) * value));
  return `#${mixed.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

/** 首页：对话主界面 */
function Home({
  title = '当前对话标题',
  messages = DEMO_MESSAGES,
  isSending = false,
  onSend,
  onNewChat,
  onCopy,
  onRegenerate,
  onFollowUp,
  onComposerResult,
  onOpenCamera,
  onOpenWorkspace,
  onPickFile,
  onPickImage,
}: HomePageProps) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);

  // 输入区状态：优先恢复路由跳转前保存的内容
  const [restoredState] = useState(loadComposerState);
  const [draft, setDraft] = useState(restoredState?.draft ?? '');
  const [deepThink, setDeepThink] = useState(restoredState?.deepThink ?? false);
  const [webSearch, setWebSearch] = useState(restoredState?.webSearch ?? false);
  const [temperature, setTemperature] = useState(
    restoredState?.temperature ?? DEFAULT_TEMPERATURE,
  );

  const listRef = useRef<HTMLElement>(null);

  // 状态已经恢复，清掉临时存储
  useEffect(() => {
    if (restoredState) clearComposerState();
  }, [restoredState]);

  // 接收子页面带回的结果（预留接口）
  useEffect(() => {
    const result = takeComposerResult();
    if (result) onComposerResult?.(result);
  }, [onComposerResult]);

  // 消息变化后滚动到底部
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const canSend = draft.trim().length > 0 && !isSending;
  const strengthIndex = Math.min(
    STRENGTH_LABELS.length - 1,
    Math.floor(temperature * STRENGTH_LABELS.length),
  );
  const strengthLabel = STRENGTH_LABELS[strengthIndex];
  const strengthColor = getStrengthColor(temperature);

  /** 离开首页前保存输入区状态，返回时恢复 */
  const persistComposer = () => {
    saveComposerState({ draft, deepThink, webSearch, temperature });
  };

  const handleDraftChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(event.target.value);
  };

  const handleSend = () => {
    const content = draft.trim();
    if (!content || isSending) return;
    onSend?.(content);
    setDraft('');
    setActionsOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // 输入法组合输入时不触发发送
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleSend();
    }
  };

  const openCamera = () => {
    setActionsOpen(false);
    persistComposer();
    if (onOpenCamera) {
      onOpenCamera();
      return;
    }
    navigate('/camera');
  };

  const openWorkspace = () => {
    setActionsOpen(false);
    persistComposer();
    if (onOpenWorkspace) {
      onOpenWorkspace();
      return;
    }
    navigate('/workspace');
  };

  const openSettings = () => {
    persistComposer();
    navigate('/setting');
  };

  const handleAction = (action: ComposerAction) => {
    switch (action) {
      case 'camera':
        openCamera();
        break;
      case 'workspace':
        openWorkspace();
        break;
      case 'file':
        setActionsOpen(false);
        onPickFile?.();
        break;
      case 'image':
        setActionsOpen(false);
        onPickImage?.();
        break;
    }
  };

  /** 切换深度思考时收起加号面板，再次点击回到输入框 */
  const toggleDeepThink = () => {
    setActionsOpen(false);
    setDeepThink((value) => !value);
  };

  return (
    <div className="chat-page">
      <header className="chat-header">
        <div className="chat-header-side">
          <button
            type="button"
            className="icon-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="打开历史对话"
          >
            <Icon name="menu" size={22} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => onNewChat?.()}
            aria-label="新建会话"
          >
            <Icon name="plus" size={22} />
          </button>
        </div>
        <h1 className="chat-title" title={title}>
          {title}
        </h1>
        <div className="chat-header-side chat-header-side-end">
          <button
            type="button"
            className="icon-button"
            onClick={openSettings}
            aria-label="打开设置"
          >
            <Icon name="settings" size={20} />
          </button>
        </div>
      </header>

      <main className="chat-messages" ref={listRef}>
        {messages.length === 0 ? (
          <div className="chat-empty">
            <p className="chat-empty-title">Oh-My-Agent</p>
            <p className="chat-empty-tip">有什么可以帮你？</p>
          </div>
        ) : (
          messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              onCopy={onCopy}
              onRegenerate={onRegenerate}
              onFollowUp={onFollowUp}
            />
          ))
        )}
      </main>

      <footer className="chat-composer">
        {actionsOpen && (
          <div className="composer-actions">
            {COMPOSER_ACTIONS.map((item) => (
              <button
                key={item.action}
                type="button"
                className="composer-action"
                onClick={() => handleAction(item.action)}
              >
                <span className="composer-action-icon">
                  <Icon name={item.icon} size={22} />
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className="composer-tools">
          <button
            type="button"
            className={`composer-tool ${deepThink ? 'is-active' : ''}`}
            onClick={toggleDeepThink}
            aria-pressed={deepThink}
          >
            <Icon name="atom" size={16} />
            <span>深度思考</span>
          </button>
          <button
            type="button"
            className={`composer-tool ${webSearch ? 'is-active' : ''}`}
            onClick={() => setWebSearch((value) => !value)}
            aria-pressed={webSearch}
          >
            <Icon name="globe" size={16} />
            <span>联网搜索</span>
          </button>
        </div>

        {deepThink ? (
          <div className="temperature-panel">
            <div className="temperature-head">
              <span>思考强度</span>
              <span className="temperature-value" style={{ color: strengthColor }}>
                {strengthLabel}
              </span>
            </div>
            <input
              type="range"
              className="temperature-range"
              min={0}
              max={1}
              step={0.1}
              value={temperature}
              onChange={(event) => setTemperature(Number(event.target.value))}
              aria-label="思考强度"
            />
          </div>
        ) : (
          <div className="composer-box">
            <button
              type="button"
              className="icon-button composer-icon"
              onClick={() => setActionsOpen((value) => !value)}
              aria-label={actionsOpen ? '收起更多操作' : '更多操作'}
              aria-expanded={actionsOpen}
            >
              <Icon name="plus" size={22} />
            </button>
            <button
              type="button"
              className="icon-button composer-icon"
              onClick={openCamera}
              aria-label="拍照"
            >
              <Icon name="camera" size={20} />
            </button>
            <textarea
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
              <Icon name="send" size={20} />
            </button>
          </div>
        )}
      </footer>

      <ChatSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpenSettings={() => {
          setSidebarOpen(false);
          openSettings();
        }}
      />
    </div>
  );
}

export default Home;
