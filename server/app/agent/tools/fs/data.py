from pydantic import BaseModel, Field
from typing import Optional


class FileReadInput(BaseModel):
    """
    文件读输入参数
    """

    path: str = Field(...,description="相对于用户目录区的路径")
    line: int = Field(...,description="文本目录的行数，从1开始，正数代表前n行，复数代表后n行，0代表全量读取")

class FileWriteInput(BaseModel) :
    """
    文件写输入参数
    """

    path : str = Field(...,description="相对于用户目录区的路径")
    mode : int = Field(... , description="文件写的模式，1代表覆写，2代表追加写")
