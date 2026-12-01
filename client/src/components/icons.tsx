import type { HTMLAttributes } from 'react';

/**
 * 图标统一从 src/assets/icons/*.svg 读取，文件名即图标名。
 * 替换图标直接改对应 svg 文件；新增图标把文件放进目录即可，无需改这里。
 */
const iconModules = import.meta.glob('../assets/icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** 文件名 -> svg 源码 */
const ICONS: Record<string, string> = {};
for (const [path, raw] of Object.entries(iconModules)) {
  const name = path.slice(path.lastIndexOf('/') + 1).replace(/\.svg$/, '');
  ICONS[name] = raw;
}

/** 已知图标名；目录里新增的文件也可以直接按文件名传入 */
export type IconName =
  | 'menu'
  | 'plus'
  | 'send'
  | 'settings'
  | 'chevron-left'
  | 'chevron-right'
  | 'close'
  | 'atom'
  | 'globe'
  | 'camera'
  | 'folder'
  | 'image'
  | 'workspace'
  | 'copy'
  | 'regenerate'
  | 'follow-up'
  | 'more'
  | 'user'
  | 'data'
  | 'appearance'
  | 'font'
  | 'model'
  | 'prompt'
  | 'support'
  | 'skills'
  | 'check'
  | (string & {});

export interface IconProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'dangerouslySetInnerHTML'> {
  /** 图标名，对应 assets/icons 下的文件名 */
  name: IconName;
  /** 宽高，默认 24 */
  size?: number;
}

/** 渲染 svg 图标，颜色跟随父级 color / currentColor */
export function Icon({ name, size = 24, className, style, ...props }: IconProps) {
  const raw = ICONS[name];
  if (!raw) {
    console.warn(`图标文件不存在：${name}.svg`);
    return null;
  }

  return (
    <span
      className={className ? `icon ${className}` : 'icon'}
      style={{ width: size, height: size, ...style }}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: raw }}
      {...props}
    />
  );
}
