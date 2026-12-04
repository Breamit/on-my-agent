import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { mount } from './mount';
import './common.css';



mount().finally(()=>{
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
})



