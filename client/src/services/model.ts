import {
  MODEL_DELETE_URL,
  MODEL_LIST_URL,
  MODEL_MODIFY_URL,
  MODEL_NEW_URL,
} from '../constant/url';
import type { ModelCreateDTO, ModelModifyDTO, ModelVO } from '../types';
import { ensureResult, httputils, unwrapResult } from '../utils/httputils';

/**
 * 模型配置接口层。
 * 接口文档没有详情接口，编辑页需要自己从列表里按 id 查找。
 */

/** 查询模型配置列表；设置页默认包含已停用的配置 */
export async function listModels(onlyActive = false): Promise<ModelVO[]> {
  return unwrapResult(
    await httputils.get<ModelVO[]>(MODEL_LIST_URL, {
      params: { only_active: onlyActive },
    }),
  );
}

/** 新增模型配置，响应里只返回掩码后的 API KEY */
export async function createModel(dto: ModelCreateDTO): Promise<ModelVO> {
  return unwrapResult(await httputils.post<ModelVO>(MODEL_NEW_URL, dto));
}

/** 修改模型配置；api_key 不传表示保持原 KEY */
export async function updateModel(dto: ModelModifyDTO): Promise<ModelVO> {
  return unwrapResult(await httputils.put<ModelVO>(MODEL_MODIFY_URL, dto));
}

/** 删除模型配置（服务端软删除） */
export async function deleteModel(id: string): Promise<void> {
  ensureResult(await httputils.delete<null>(MODEL_DELETE_URL, { params: { id } }));
}
