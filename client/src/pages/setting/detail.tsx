import { useParams } from 'react-router-dom';
import PlaceholderPage from '../../components/PlaceholderPage';
import { SETTING_SECTION_MAP } from './sections';

/** 设置二级页面（占位），路由 /setting/:section */
function SettingDetail() {
  const { section } = useParams<{ section: string }>();
  const meta = section ? SETTING_SECTION_MAP[section] : undefined;

  return (
    <PlaceholderPage
      title={meta?.title ?? '设置'}
      icon={meta?.icon ?? 'settings'}
      tip="功能待实现"
      backTo="/setting"
    />
  );
}

export default SettingDetail;
