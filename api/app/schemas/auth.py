"""Esquemas de autenticación y perfil de usuario."""

from datetime import datetime

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=6, max_length=128)


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: str = Field(min_length=5, max_length=255)
    phone: str = Field(min_length=7, max_length=32)
    password: str = Field(min_length=6, max_length=128)


class UserUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=160)
    phone: str | None = Field(default=None, min_length=7, max_length=32)


class UserOut(BaseModel):
    id: int
    email: str
    role: str
    full_name: str | None = None
    phone: str | None = None
    is_active: bool = True
    created_at: datetime

    model_config = {"from_attributes": True}
