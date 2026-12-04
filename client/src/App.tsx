import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/home';
import Setting from './pages/setting';
import SettingDetail from './pages/setting/detail';
import SettingAccount from './pages/setting/account';
import SettingData from './pages/setting/data';
import SettingFeature from './pages/setting/feature';
import SettingFont from './pages/setting/font';
import SettingModel from './pages/setting/model';
import ModelModify from './pages/setting/model-modify';
import SettingPrompt from './pages/setting/prompt';
import PromptDetail from './pages/setting/prompt-detail';
import Camera from './pages/camera';
import Workspace from './pages/workspace';
import Login from './pages/login';


function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 首页：对话 */}
        <Route path="/" element={<Home />} />
        {/* 登录页 */}
        <Route path="/login" element={<Login />} />
        {/* 设置页 */}
        <Route path="/setting" element={<Setting />} />
        {/* 设置二级页面 */}
        <Route path="/setting/account" element={<SettingAccount />} />
        <Route path="/setting/data" element={<SettingData />} />
        <Route path="/setting/feature" element={<SettingFeature />} />
        <Route path="/setting/font" element={<SettingFont />} />
        <Route path="/setting/model" element={<SettingModel />} />
        <Route path="/setting/model/modify" element={<ModelModify />} />
        <Route path="/setting/prompt" element={<SettingPrompt />} />
        <Route path="/setting/prompt/detail" element={<PromptDetail />} />
        {/* 其余设置二级页面（占位） */}
        <Route path="/setting/:section" element={<SettingDetail />} />
        {/* 拍照页（占位） */}
        <Route path="/camera" element={<Camera />} />
        {/* 工作区页（占位） */}
        <Route path="/workspace" element={<Workspace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
