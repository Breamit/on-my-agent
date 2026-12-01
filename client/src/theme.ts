/**
 * 主题加载：读取 public/theme.json，把主题对应的 CSS 变量写入 :root。
 *
 * 文件结构：
 *   default      默认主题名
 *   themes       主题名 -> 完整变量表（键名必须带 --color- / --radius- / --font-size- 前缀）
 *
 * 颜色值统一使用 #rrggbb 或 #rrggbbaa，不使用 rgb()/rgba() 等函数。
 */

/** 主题文件结构 */
export interface ThemeFile {
  /** 默认主题名，必须是 themes 的 key */
  default: string;
  /** 每个主题都是一份完整的 CSS 变量表 */
  themes: Record<string, Record<string, string>>;
}

/** 允许写入根节点的变量前缀，避免主题文件塞入任意 CSS */
const THEME_PREFIXES = ['--color-', '--radius-', '--font-size-'];

/** 用户选择的主题，持久化在本地 */
const THEME_STORAGE_KEY = 'oma:theme';

/** 已加载的主题文件 */
let themeFile: ThemeFile | null = null;
/** 当前主题名 */
let currentTheme = '';
/** 上一次写入的变量名，切换主题时先清理，避免残留 */
let appliedVars: string[] = [];

/** 读取本地保存的主题名 */
function readStoredTheme(): string {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/** 把一份主题变量表应用到 :root */
function applyVars(vars: Record<string, string>): void {
  const root = document.documentElement;
  for (const key of appliedVars) {
    root.style.removeProperty(key);
  }
  appliedVars = [];

  for (const [key, value] of Object.entries(vars)) {
    if (!THEME_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      console.warn(`主题变量前缀不合法，已忽略：${key}`);
      continue;
    }
    root.style.setProperty(key, value);
    appliedVars.push(key);
  }
}

/** 切换主题，需先 loadTheme 成功；切换结果会记住 */
export function setTheme(name: string): void {
  const vars = themeFile?.themes[name];
  if (!vars) {
    console.warn(`主题不存在：${name}`);
    return;
  }
  applyVars(vars);
  currentTheme = name;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, name);
  } catch {
    // 存储不可用时只影响下次启动，不影响本次切换
  }
}

/** 获取可用的主题名列表 */
export function getThemes(): string[] {
  return themeFile ? Object.keys(themeFile.themes) : [];
}

/** 获取当前主题名 */
export function getCurrentTheme(): string {
  return currentTheme;
}

/** 启动时加载主题配置，失败不阻塞界面渲染 */
export async function loadTheme(): Promise<void> {
  try {
    const response = await fetch('/theme.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const file = (await response.json()) as ThemeFile;
    const names = Object.keys(file.themes ?? {});
    if (names.length === 0) {
      throw new Error('theme.json 中没有可用的主题');
    }

    themeFile = file;
    const stored = readStoredTheme();
    const preferred =
      stored && file.themes[stored]
        ? stored
        : file.default && file.themes[file.default]
          ? file.default
          : names[0];
    setTheme(preferred);
  } catch (error) {
    console.warn('主题配置加载失败，使用默认样式：', error);
  }
}
