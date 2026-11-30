"""密码哈希与校验（bcrypt）。"""

import bcrypt as _bcrypt


def bcrypt(password: str) -> str:
    """加密密码，返回可直接入库的哈希字符串。"""
    return _bcrypt.hashpw(
        password.encode("utf-8"), _bcrypt.gensalt()
    ).decode("utf-8")


def equals(raw_password: str, stored_hash: str | None) -> bool:
    """校验明文密码与库里的 bcrypt 哈希是否匹配。

    第一个参数是用户输入的明文，第二个是数据库里存的 $2b$... 哈希。
    bcrypt 每次加密都会生成随机盐，同一个密码两次加密结果不同，不能直接
    用 == 比较；checkpw 会从 stored_hash 中取出盐，用同样的参数重新计算。
    """
    if not stored_hash:
        return False
    try:
        return _bcrypt.checkpw(
            raw_password.encode("utf-8"), stored_hash.encode("utf-8")
        )
    except ValueError:
        # 库里的哈希格式不合法时按不匹配处理
        return False
