import { loadTheme } from './theme';
import {appDataDir} from '@tauri-apps/api/path';
import {LOCAL_STORAGE_PATH} from './constant/store.ts'


/**
 * 本地文件夹目录，这里用类似json的格式标识，带后缀就是文件
 * AppData {
 *      "database" : [
 *          "session.db" , 
 *          "chatmessage.db",
 *      ]
 *      "config" : [
 *          "config.json",
 *          "theme.json"
 *      ]
 *      "extension" : [
 *          "extension-name.html" 
 *      ]    
 * }
 * 
 */


export async function mount() : Promise<void> {
    await loadTheme();

    // 加载变量
    localStorage.setItem(LOCAL_STORAGE_PATH , await appDataDir());
}