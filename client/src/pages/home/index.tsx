import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent, SubmitEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import ChatSidebar from '../../components/ChatSidebar';
import type {
  ConversationAction,
  ConversationGroup,
  ConversationItem,
} from '../../components/ChatSidebar';
import ChatMessage from '../../components/ChatMessage';
import type { ChatMessageData } from '../../components/ChatMessage';
import Dialog from '../../components/Dialog';
import { Icon } from '../../components/icons';
import type { IconName } from '../../components/icons';
import { getStoredUser, hasJwtToken } from '../../services/auth';
import { listModels } from '../../services/model';
import {
  createSession,
  deleteSession,
  getSessionDetail,
  listSessions,
  updateSession,
} from '../../services/session';
import type { SessionVO } from '../../types';
import {
  DEFAULT_TEMPERATURE,
  clearComposerPhotos,
  clearComposerState,
  loadComposerPhotos,
  loadComposerState,
  saveComposerPhotos,
  saveComposerState,
  takeCameraFiles,
  takeComposerResult,
} from './composerState';
import type { ComposerAction, ComposerResult } from './composerState';
import './style.css';

/** 页面预留接口，接入业务时由上层传入数据与回调 */
export interface HomePageProps {
  title?: string;
  messages?: ChatMessageData[];
  isSending?: boolean;
  /** 提交内容；photos 为顺带提交的照片，可同时多张；sessionId 为首次发送时新建的会话 */
  onSend?: (content: string, photos: File[], sessionId: string) => void;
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

/** 默认空消息列表，避免每次渲染新建数组触发滚动 effect */
const EMPTY_MESSAGES: ChatMessageData[] = [];

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败';
}

/** 标题为空（首条消息还没生成标题）时显示占位 */
function displaySessionTitle(session: SessionVO): string {
  return session.title.trim() || '新对话';
}

/** 置顶优先，其余按最近对话时间倒序 */
function sortSessions(sessions: SessionVO[]): SessionVO[] {
  return [...sessions].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    const aTime = a.last_conversation_at ?? a.created_at;
    const bTime = b.last_conversation_at ?? b.created_at;
    return bTime.localeCompare(aTime);
  });
}

/** 按最近活动时间给会话分组，置顶单独一组 */
function buildSessionGroups(sessions: SessionVO[]): ConversationGroup[] {
  const pinned: ConversationItem[] = [];
  const today: ConversationItem[] = [];
  const yesterday: ConversationItem[] = [];
  const week: ConversationItem[] = [];
  const earlier: ConversationItem[] = [];

  /** 今天零点往前推几天的时间戳 */
  const startOfDay = (daysAgo: number): number => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - daysAgo);
    return date.getTime();
  };
  const todayStart = startOfDay(0);
  const yesterdayStart = startOfDay(1);
  const weekStart = startOfDay(7);

  for (const session of sessions) {
    const item: ConversationItem = {
      id: session.id,
      title: displaySessionTitle(session),
      isPinned: session.is_pinned,
    };
    if (session.is_pinned) {
      pinned.push(item);
      continue;
    }

    const time = Date.parse(session.last_conversation_at ?? session.created_at);
    if (time >= todayStart) today.push(item);
    else if (time >= yesterdayStart) yesterday.push(item);
    else if (time >= weekStart) week.push(item);
    else earlier.push(item);
  }

  return [
    { label: '置顶', items: pinned },
    { label: '今天', items: today },
    { label: '昨天', items: yesterday },
    { label: '七天内', items: week },
    { label: '更早', items: earlier },
  ].filter((group) => group.items.length > 0);
}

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

interface PhotoThumbProps {
  file: File;
  label: string;
  onRemove: () => void;
}

/** 待发送照片缩略图：自己管理 object URL，卸载时释放 */
function PhotoThumb({ file, label, onRemove }: PhotoThumbProps) {
  const [url, setUrl] = useState('');

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
      setUrl('');
    };
  }, [file]);

  return (
    <div className="composer-photo">
      {url && <img src={url} alt={label} />}
      <button
        type="button"
        className="composer-photo-remove"
        onClick={onRemove}
        aria-label="移除照片"
      >
        <Icon name="close" size={12} />
      </button>
    </div>
  );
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
  title,
  messages = EMPTY_MESSAGES,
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
  // 待发送照片：每次拍照带回一张，多次拍照累加，发送时一起提交
  const [photos, setPhotos] = useState<File[]>(loadComposerPhotos);

  // 会话列表与当前会话
  const [sessions, setSessions] = useState<SessionVO[]>([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [sessionBusy, setSessionBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [renameTarget, setRenameTarget] = useState<SessionVO | null>(null);
  const [renameTitle, setRenameTitle] = useState('');
  const [renameError, setRenameError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SessionVO | null>(null);
  const [storedUser] = useState(getStoredUser);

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

  // 拍照页返回时取走照片；多次拍照会累加，发送时一起提交
  useEffect(() => {
    const files = takeCameraFiles();
    if (files.length === 0) return;
    setPhotos((prev) => {
      const next = [...prev, ...files];
      saveComposerPhotos(next);
      return next;
    });
  }, []);

  // 登录后加载会话列表
  const loadSessions = useCallback(async () => {
    if (!hasJwtToken()) return;
    try {
      const page = await listSessions(1, 100);
      setSessions(sortSessions(page.items));
    } catch (err) {
      setNotice(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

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
    saveComposerPhotos(photos);
  };

  const handleDraftChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(event.target.value);
  };

  /** 移除一张待发送照片，并同步模块级存储 */
  const removePhoto = (index: number) => {
    setPhotos((prev) => {
      const next = prev.filter((_, itemIndex) => itemIndex !== index);
      saveComposerPhotos(next);
      return next;
    });
  };

  /** 首次发送时创建会话，之后直接沿用当前会话 */
  const ensureSession = async (): Promise<string | null> => {
    if (activeSessionId) return activeSessionId;

    if (!hasJwtToken()) {
      persistComposer();
      navigate('/login', { state: { from: '/' } });
      return null;
    }

    const models = await listModels(true);
    const model = models.find((item) => item.is_default) ?? models[0];
    if (!model) {
      setNotice('还没有可用的模型配置，请先在设置中添加并启用一个模型。');
      return null;
    }

    const session = await createSession({ model_config_id: model.id });
    setSessions((prev) => sortSessions([session, ...prev]));
    setActiveSessionId(session.id);
    return session.id;
  };

  const handleSend = async () => {
    const content = draft.trim();
    if (!content || isSending || sessionBusy) return;

    setSessionBusy(true);
    try {
      const sessionId = await ensureSession();
      if (!sessionId) return;

      onSend?.(content, photos, sessionId);
      setDraft('');
      setActionsOpen(false);
      setPhotos([]);
      clearComposerPhotos();
    } catch (err) {
      setNotice(getErrorMessage(err));
    } finally {
      setSessionBusy(false);
    }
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

  /** 新建会话：只重置为「新对话」，首次发送时才真正创建 */
  const handleNewChat = () => {
    if (onNewChat) {
      onNewChat();
      return;
    }
    setActiveSessionId('');
    setActionsOpen(false);
  };

  /** 选中会话，并刷新一次详情，保证自动生成的标题是最新的 */
  const handleSelectSession = async (id: string) => {
    setActiveSessionId(id);
    try {
      const detail = await getSessionDetail(id);
      setSessions((prev) => sortSessions(prev.map((item) => (item.id === id ? detail : item))));
    } catch {
      // 详情刷新失败时沿用列表里的数据
    }
  };

  /** 置顶 / 取消置顶 */
  const togglePin = async (target: SessionVO) => {
    try {
      const updated = await updateSession({
        id: target.id,
        is_pinned: !target.is_pinned,
      });
      setSessions((prev) =>
        sortSessions(prev.map((item) => (item.id === target.id ? updated : item))),
      );
    } catch (err) {
      setNotice(getErrorMessage(err));
    }
  };

  const handleItemAction = (action: ConversationAction, id: string) => {
    const target = sessions.find((item) => item.id === id);
    if (!target) return;

    if (action === 'rename') {
      setRenameTarget(target);
      setRenameTitle(displaySessionTitle(target));
      setRenameError('');
    } else if (action === 'pin') {
      void togglePin(target);
    } else if (action === 'delete') {
      setDeleteTarget(target);
    }
  };

  const handleRenameSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!renameTarget || sessionBusy) return;

    const nextTitle = renameTitle.trim();
    if (!nextTitle) {
      setRenameError('请输入会话标题');
      return;
    }

    setRenameError('');
    setSessionBusy(true);
    try {
      const updated = await updateSession({ id: renameTarget.id, title: nextTitle });
      setSessions((prev) =>
        sortSessions(prev.map((item) => (item.id === renameTarget.id ? updated : item))),
      );
      setRenameTarget(null);
    } catch (err) {
      setRenameError(getErrorMessage(err));
    } finally {
      setSessionBusy(false);
    }
  };

  const handleDeleteSession = async () => {
    if (!deleteTarget || sessionBusy) return;

    setSessionBusy(true);
    try {
      await deleteSession(deleteTarget.id);
      setSessions((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      if (activeSessionId === deleteTarget.id) setActiveSessionId('');
      setDeleteTarget(null);
    } catch (err) {
      setNotice(getErrorMessage(err));
    } finally {
      setSessionBusy(false);
    }
  };

  const activeSession = sessions.find((item) => item.id === activeSessionId);
  const headerTitle = title ?? (activeSession ? displaySessionTitle(activeSession) : '新对话');
  const sessionGroups = buildSessionGroups(sessions);
  const userName = storedUser?.nickname || storedUser?.username || '未登录';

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
            onClick={handleNewChat}
            aria-label="新建会话"
          >
            <Icon name="plus" size={22} />
          </button>
        </div>
        <h1 className="chat-title" title={headerTitle}>
          {headerTitle}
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
        {photos.length > 0 && (
          <div className="composer-photos">
            {photos.map((file, index) => (
              <PhotoThumb
                key={`${file.name}-${index}`}
                file={file}
                label={`待发送照片 ${index + 1}`}
                onRemove={() => removePhoto(index)}
              />
            ))}
          </div>
        )}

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
        groups={sessionGroups}
        activeId={activeSessionId}
        userName={userName}
        onClose={() => setSidebarOpen(false)}
        onSelect={handleSelectSession}
        onItemAction={handleItemAction}
        onOpenSettings={() => {
          setSidebarOpen(false);
          openSettings();
        }}
      />

      <Dialog
        open={renameTarget !== null}
        title="重命名会话"
        onClose={() => {
          if (!sessionBusy) setRenameTarget(null);
        }}
        dismissible={!sessionBusy}
        footer={
          <div className="dialog-actions">
            <button
              type="button"
              className="dialog-button"
              onClick={() => setRenameTarget(null)}
              disabled={sessionBusy}
            >
              取消
            </button>
            <button
              type="submit"
              form="rename-session-form"
              className="dialog-button is-primary"
              disabled={sessionBusy}
            >
              {sessionBusy ? '保存中...' : '保存'}
            </button>
          </div>
        }
      >
        <form id="rename-session-form" onSubmit={handleRenameSubmit}>
          <div className="chat-dialog-field">
            <label className="chat-dialog-label" htmlFor="rename-session-input">
              标题
            </label>
            <input
              id="rename-session-input"
              className="chat-dialog-input"
              value={renameTitle}
              onChange={(event) => setRenameTitle(event.target.value)}
              placeholder="请输入会话标题"
            />
          </div>
          {renameError && <p className="chat-dialog-error">{renameError}</p>}
        </form>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        title="删除会话"
        onClose={() => {
          if (!sessionBusy) setDeleteTarget(null);
        }}
        dismissible={!sessionBusy}
        footer={
          <div className="dialog-actions">
            <button
              type="button"
              className="dialog-button"
              onClick={() => setDeleteTarget(null)}
              disabled={sessionBusy}
            >
              取消
            </button>
            <button
              type="button"
              className="dialog-button is-danger"
              onClick={handleDeleteSession}
              disabled={sessionBusy}
            >
              {sessionBusy ? '删除中...' : '删除'}
            </button>
          </div>
        }
      >
        <p className="chat-dialog-text">删除后该会话将从列表中移除，且无法恢复。</p>
      </Dialog>

      <Dialog
        open={notice !== ''}
        title="提示"
        onClose={() => setNotice('')}
        footer={
          <div className="dialog-actions">
            <button
              type="button"
              className="dialog-button is-primary"
              onClick={() => setNotice('')}
            >
              知道了
            </button>
          </div>
        }
      >
        <p className="chat-dialog-text">{notice}</p>
      </Dialog>
    </div>
  );
}

export default Home;
