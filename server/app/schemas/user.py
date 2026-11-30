"""用户模块的 DTO / VO。"""

from pydantic import BaseModel, ConfigDict, Field, model_validator


class UserCreateDTO(BaseModel):
    username: str = Field(..., min_length=3, max_length=64, pattern=r"^\w+$")
    password: str = Field(..., min_length=6, max_length=64)
    nickname: str = Field("", max_length=64)


class UserVO(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    username: str
    nickname: str


class UserModifyDTO(BaseModel):
    """修改用户信息；用户由路径中的 user_id 定位，nickname 只是可改字段。"""

    nickname: str | None = Field(None, min_length=3, max_length=64, pattern=r"^\w+$")
    old_password: str | None = Field(None, min_length=6, max_length=64)
    new_password: str | None = Field(None, min_length=6, max_length=64)

    @model_validator(mode="after")
    def check_password_pair(self) -> "UserModifyDTO":
        if (self.old_password is None) != (self.new_password is None):
            raise ValueError("修改密码时 old_password 和 new_password 必须同时提供")
        return self

class UserLoginDTO(BaseModel):
    username: str = Field(..., min_length=3, max_length=64, pattern=r"^\w+$")
    password: str = Field(..., min_length=6, max_length=64)

