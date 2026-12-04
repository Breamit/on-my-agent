/**
 * 首页输入区状态的跨路由保存。
 *
 * 跳转拍照 / 工作区 / 设置前调用 saveComposerState 保存输入区状态，
 * 返回首页时由首页恢复，避免草稿和开关丢失。
 *
 * 子页面后续可以调用 saveComposerResult 携带结果返回首页，
 * 首页通过 takeComposerResult 读取后交给 onComposerResult 回调。
 */

/** 输入区状态 */
export interface ComposerState {
  /** 草稿文本 */
  draft: string;
  /** 深度思考开关 */
  deepThink: boolean;
  /** 联网搜索开关 */
  webSearch: boolean;
  /** 温度值 */
  temperature: number;
}

/** 输入区可发起的操作 */
export type ComposerAction = 'camera' | 'file' | 'image' | 'workspace';

/** 子页面返回首页时携带的结果，payload 由后续业务定义 */
export interface ComposerResult {
  action: ComposerAction;
  payload?: unknown;
}

/** 温度默认值 */
export const DEFAULT_TEMPERATURE = 0.7;

/**
 * 拍照结果：File 不能走 sessionStorage 的 JSON 序列化，
 * 用模块变量在路由之间传递，首页取走后清空。
 */
let pendingCameraFiles: File[] = [];

/** 拍照页保存拍到的照片（一次一张） */
export function saveCameraFiles(files: File[]): void {
  pendingCameraFiles = files;
}

/** 首页取走拍照结果并清空；可多次调用累加多张照片 */
export function takeCameraFiles(): File[] {
  const files = pendingCameraFiles;
  pendingCameraFiles = [];
  return files;
}

/**
 * 首页未发送的照片：首页卸载（去拍照 / 设置等）后通过它恢复，
 * File 同样不能放进 sessionStorage。
 */
let composerPhotos: File[] = [];

/** 保存待发送照片 */
export function saveComposerPhotos(files: File[]): void {
  composerPhotos = files;
}

/** 读取待发送照片 */
export function loadComposerPhotos(): File[] {
  return composerPhotos;
}

/** 清空待发送照片 */
export function clearComposerPhotos(): void {
  composerPhotos = [];
}

const STATE_KEY = 'oma:home:composer-state';
const RESULT_KEY = 'oma:home:composer-result';

/** 保存输入区状态 */
export function saveComposerState(state: ComposerState): void {
  try {
    sessionStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('保存输入区状态失败：', error);
  }
}

/** 读取输入区状态；字段缺失或格式错误时返回默认值 */
export function loadComposerState(): ComposerState | null {
  try {
    const raw = sessionStorage.getItem(STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ComposerState>;
    return {
      draft: typeof parsed.draft === 'string' ? parsed.draft : '',
      deepThink: parsed.deepThink === true,
      webSearch: parsed.webSearch === true,
      temperature:
        typeof parsed.temperature === 'number' ? parsed.temperature : DEFAULT_TEMPERATURE,
    };
  } catch (error) {
    console.warn('读取输入区状态失败：', error);
    return null;
  }
}

/** 清空已保存的输入区状态 */
export function clearComposerState(): void {
  try {
    sessionStorage.removeItem(STATE_KEY);
  } catch {
    // 存储不可用时忽略
  }
}

/** 子页面保存要带回首页的结果 */
export function saveComposerResult(result: ComposerResult): void {
  try {
    sessionStorage.setItem(RESULT_KEY, JSON.stringify(result));
  } catch (error) {
    console.warn('保存返回结果失败：', error);
  }
}

/** 首页读取并清除子页面带回的结果 */
export function takeComposerResult(): ComposerResult | null {
  try {
    const raw = sessionStorage.getItem(RESULT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(RESULT_KEY);
    return JSON.parse(raw) as ComposerResult;
  } catch (error) {
    console.warn('读取返回结果失败：', error);
    return null;
  }
}
