"""API KEY 加解密（AES-256-GCM）。

主密钥来自 APP_AES_KEY（Base64 编码的 32 字节），每条记录用随机 salt
派生独立密钥，随机 nonce 加密，密文 / nonce / salt 分开存。
"""

import base64
import os

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from app.common.config import settings

_SALT_SIZE = 16
_NONCE_SIZE = 12


def _master_key() -> bytes:
    key = base64.b64decode(settings.aes_key)
    if len(key) != 32:
        raise ValueError("APP_AES_KEY 必须是 Base64 编码的 32 字节")
    return key


def _derive_key(salt: bytes) -> bytes:
    return HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        info=b"api-key",
    ).derive(_master_key())


def encrypt_api_key(plain: str) -> tuple[str, str, str]:
    """加密 API KEY，返回 (ciphertext, nonce, salt)，均为 Base64。"""
    salt = os.urandom(_SALT_SIZE)
    nonce = os.urandom(_NONCE_SIZE)
    ciphertext = AESGCM(_derive_key(salt)).encrypt(
        nonce, plain.encode("utf-8"), None
    )
    return (
        base64.b64encode(ciphertext).decode(),
        base64.b64encode(nonce).decode(),
        base64.b64encode(salt).decode(),
    )


def decrypt_api_key(ciphertext: str, nonce: str, salt: str) -> str:
    """解密数据库里的 API KEY。"""
    return AESGCM(_derive_key(base64.b64decode(salt))).decrypt(
        base64.b64decode(nonce), base64.b64decode(ciphertext), None
    ).decode("utf-8")
