import {useState } from 'react';
import Dialog from '../../components/Dialog';
import SubPage from '../../components/SubPage';
import { getLocalStoragePath, clearAllLocalRecords } from './dataService';
import './subpages.css';

/** 数据管理：展示本地 SQLite 地址，提供清空历史记录的入口 */
function SettingData() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');



  const openConfirm = () => {
    setError('');
    setConfirmOpen(true);
  };

  const closeConfirm = () => {
    if (deleting) return;
    setConfirmOpen(false);
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await clearAllLocalRecords();
      setConfirmOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SubPage title="数据管理" bodyClassName="settings-content">
      <div className="settings-card data-path-card">
        <p className="data-path-label">本地存储</p>
        <p className="data-path">{getLocalStoragePath()}</p>
      </div>

      <div className="settings-card">
        <button type="button" className="danger-row" onClick={openConfirm}>
          删除所有历史记录
        </button>
      </div>

      <Dialog
        open={confirmOpen}
        title="删除所有历史记录"
        onClose={closeConfirm}
        dismissible={!deleting}
        footer={
          <div className="dialog-actions">
            <button
              type="button"
              className="dialog-button"
              onClick={closeConfirm}
              disabled={deleting}
            >
              取消
            </button>
            <button
              type="button"
              className="dialog-button is-danger"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? '删除中...' : '删除'}
            </button>
          </div>
        }
      >
        <p className="dialog-text">本地保存的历史记录会全部删除，且无法恢复。</p>
        {error && <p className="form-error">{error}</p>}
      </Dialog>
    </SubPage>
  );
}

export default SettingData;
