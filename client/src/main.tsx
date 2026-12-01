import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { loadTheme } from './theme';
import './common.css';

// 先加载主题配置再渲染，避免启动时颜色闪一下
loadTheme().finally(() => {
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
