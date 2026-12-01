/** 本地 SQLite 地址占位，后续通过 Tauri path API 获取 */
export const LOCAL_DB_PATH = 'appLocalData/oh-my-agent/local.db';

/** 删除本地全部历史记录，后续在这里清理 SQLite */
export async function clearAllLocalRecords(): Promise<void> {
  await new Promise((resolve) => window.setTimeout(resolve, 300));
}
