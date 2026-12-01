/** 后端统一响应体：{ code, message, data } */
export interface Result<T> {
  code: number;
  message: string;
  data: T | null;
}

/** 分页响应体 */
export interface PageResult<T> {
  total: number;
  page: number;
  page_size: number;
  items: T[];
}
