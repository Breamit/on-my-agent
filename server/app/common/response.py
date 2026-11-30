"""统一响应体（对应 SpringBoot 里的 Result<T>）。

所有接口统一返回：{ "code": 0, "message": "success", "data": ... }
"""

from typing import Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class Result(BaseModel, Generic[T]):
    code: int = 0
    message: str = "success"
    data: T | None = None

    @classmethod
    def ok(cls, data: T | None = None, message: str = "success") -> "Result[T]":
        return cls(code=0, message=message, data=data)

    @classmethod
    def fail(cls, code: int, message: str) -> "Result[T]":
        return cls(code=code, message=message, data=None)


class PageResult(BaseModel, Generic[T]):
    """分页数据，作为 Result.data 返回。

    page 从 1 开始；offset = (page - 1) * page_size。
    """

    total: int = 0
    page: int = 1
    page_size: int = 20
    items: list[T] = Field(default_factory=list)

    # @classmethod
    # def ok(
    #     cls,
    #     items: list[T],
    #     total: int,
    #     page: int = 1,
    #     page_size: int = 20,
    # ) -> "PageResult[T]":
    #     """构造成功页。total 是总条数，不能从 items 推导。"""
    #     return cls(total=total, page=page, page_size=page_size, items=items)

    # @classmethod
    # def fail(cls, page: int = 1, page_size: int = 20) -> "PageResult[T]":
    #     """返回空页；错误码和文案仍由外层 Result.fail 表达。"""
    #     return cls(total=0, page=page, page_size=page_size, items=[])