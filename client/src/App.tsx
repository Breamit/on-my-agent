import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/home';
import Setting from './pages/setting';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 首页：对话 */}
        <Route path="/" element={<Home />} />
        {/* 登录页 */}
        <Route path="/login" element={<div>登录</div>} />
        {/* 设置页 */}
        <Route path="/setting" element={<Setting />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
