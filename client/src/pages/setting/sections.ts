import type { IconName } from '../../components/icons';

/** 设置二级页面 */
export interface SettingSection {
  /** 路由片段：/setting/<section> */
  section: string;
  title: string;
  icon: IconName;
}

/** 一级设置页按组展示 */
export const SETTING_GROUPS: SettingSection[][] = [
  [
    { section: 'account', title: '账号管理', icon: 'user' },
    { section: 'data', title: '数据管理', icon: 'data' },
  ],
  [
    { section: 'feature', title: '外观', icon: 'appearance' },
    { section: 'font', title: '字体大小', icon: 'font' },
  ],
  [
    { section: 'model', title: '模型配置', icon: 'model' },
    { section: 'prompt', title: '我的提示词', icon: 'prompt' },
    { section: 'support', title: '支持', icon: 'support' },
    { section: 'skills', title: '技能 skills', icon: 'skills' },
  ],
  [{ section: 'workspace', title: '我的工作区', icon: 'workspace' }],
];

/** 二级页面元信息查找表 */
export const SETTING_SECTION_MAP: Record<string, SettingSection> = Object.fromEntries(
  SETTING_GROUPS.flat().map((item) => [item.section, item]),
);
