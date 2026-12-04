import {LOCAL_STORAGE_PATH} from '../../constant/store.ts'

/** 本地 SQLite 地址占位，后续通过 Tauri path API 获取 */
export const DEFAULT_LOCAL_DB_PATH = '未知位置';

/** 删除本地全部历史记录，后续在这里清理 SQLite */
export async function clearAllLocalRecords(): Promise<void> {
  await new Promise((resolve) => window.setTimeout(resolve, 300));
}

export function getLocalStoragePath() {
  return localStorage.getItem(LOCAL_STORAGE_PATH);
}
