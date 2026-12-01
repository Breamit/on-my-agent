import { useSearchParams } from 'react-router-dom';
import PlaceholderPage from '../../components/PlaceholderPage';

/** 模型配置编辑页：mode=new 为新建，mode=change 为修改 */
function ModelModify() {
  const [searchParams] = useSearchParams();
  const isNew = searchParams.get('mode') === 'new';

  return (
    <PlaceholderPage
      title={isNew ? '添加模型配置' : '编辑模型配置'}
      icon="model"
      tip="配置表单待实现"
      backTo="/setting/model"
    />
  );
}

export default ModelModify;
