/**
 * 主题加载：读取 public/theme.json，把配置写入 :root 的 CSS 变量。
 * 目前只开放颜色、圆角、字号三类配置，其余样式常量留在 common.css 里。
 */

export interface ThemeConfig {
  color?: Record<string, string>;
  radius?: Record<string, string>;
  fontSize?: Record<string, string>;
}

/** 配置分组与 CSS 变量前缀的对应关系 */
const THEME_GROUPS: Array<[keyof ThemeConfig, string]> = [
  ['color', '--color-'],
  ['radius', '--radius-'],
  ['fontSize', '--font-size-'],
];

/** 驼峰转短横线：primaryPressed -> primary-pressed */
function toKebabCase(key: string): string {
  return key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}

/** 把主题配置应用到根节点，未提供或加载失败时沿用 common.css 中的默认值 */
export function applyTheme(theme: ThemeConfig): void {
  const root = document.documentElement;
  for (const [group, prefix] of THEME_GROUPS) {
    const values = theme[group];
    if (!values) continue;
    for (const [key, value] of Object.entries(values)) {
      root.style.setProperty(`${prefix}${toKebabCase(key)}`, value);
    }
  }
}

/** 启动时加载主题配置，失败不阻塞界面渲染 */
export async function loadTheme(): Promise<void> {
  try {
    const response = await fetch('/theme.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    applyTheme((await response.json()) as ThemeConfig);
  } catch (error) {
    console.warn('主题配置加载失败，使用默认样式：', error);
  }
}
