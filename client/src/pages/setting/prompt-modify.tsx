import { useSearchParams } from 'react-router-dom';
import PlaceholderPage from '../../components/PlaceholderPage';

/** 提示词编辑页：mode=new 为新建，mode=change 为修改 */
function PromptModify() {
  const [searchParams] = useSearchParams();
  const isNew = searchParams.get('mode') === 'new';

  return (
    <PlaceholderPage
      title={isNew ? '添加提示词' : '编辑提示词'}
      icon="prompt"
      tip="编辑表单待实现"
      backTo="/setting/prompt"
    />
  );
}

export default PromptModify;
