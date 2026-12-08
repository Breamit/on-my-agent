from langchain_core.tools import tool
from pathlib import Path
from app.common.context import context
from app.common.config import settings
from itertools import islice
from collections import deque
from app.agent.tools.fs.data import *






@tool(
    "readText" , 
    description="以文本的形式读文件",
    args_schema=FileReadInput,
    return_direct=False
)
def readText(path:str , line:int) -> str:
    # 先检查这个路径是否合法
    root = (Path(settings.workspace_root) /  Path(context.data.get("user_id"))).resolve()

    if Path(path).is_absolute() or ".." in Path(path).parts:
        return "路径越界，禁止访问"
    
    target = (root / Path(path)).resolve()
    if not target.exists():
        return "该路径不存在"

    if target.is_dir():
        return "该路径不是文件"

    # 检查是否逃逸
    if not target.is_relative_to(root):
        return "路径逃逸，禁止读写"


    res:list[str] = []

    # 读取文本
    with open(target , encoding='utf-8') as f:
        if line > 0:
            res = list(islice(f , line))
        elif line < 0:
            res = list(deque(f , maxlen=abs(line)))
        else:
            res = f.readlines()


    return "".join(res)


