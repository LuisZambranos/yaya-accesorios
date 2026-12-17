"""Seguridad core: hashing Argon2, JWT de acceso, refresh tokens y guards."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

import jwt
from fastapi import Cookie, Depends, HTTPException, Response, status
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.user import User

password_hasher = PasswordHash.recommended()


def hash_password(plain_password: str) -> str:
    """Genera hash Argon2id seguro."""
    return password_hasher.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifica contraseña contra su hash Argon2id."""
    return password_hasher.verify(plain_password, hashed_password)


def generate_refresh_token() -> str:
    """Genera un refresh token opaco criptográficamente seguro."""
    return secrets.token_urlsafe(48)


def hash_refresh_token(token: str) -> str:
    """Calcula el digest SHA-256 hexadecimal para almacenar en BD."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_access_token(user_id: int, role: str) -> str:
    """Firma un JWT de acceso de corta duración con rol de usuario."""
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_access_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    """Decodifica y valida un JWT; lanza 401 si expiró o es inválido."""
    settings = get_settings()
    try:
        return jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesión inválida o expirada",
        ) from exc


def set_auth_cookies(response: Response, access_token: str, refresh_token: str) -> None:
    """Guarda el access token y el refresh token en cookies HttpOnly."""
    settings = get_settings()
    response.set_cookie(
        key=settings.auth_cookie_name,
        value=access_token,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        max_age=settings.jwt_access_expire_minutes * 60,
        path="/",
    )
    response.set_cookie(
        key=settings.refresh_cookie_name,
        value=refresh_token,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        max_age=settings.jwt_refresh_expire_days * 86400,
        path="/api/v1/auth",
    )


def clear_auth_cookies(response: Response) -> None:
    """Elimina las cookies de acceso y refresh."""
    settings = get_settings()
    response.delete_cookie(
        key=settings.auth_cookie_name,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        path="/",
    )
    response.delete_cookie(
        key=settings.refresh_cookie_name,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        path="/api/v1/auth",
    )


def _resolve_user_from_token(db: Session, token: str) -> User:
    payload = decode_access_token(token)
    sub = payload.get("sub")
    if not sub or not str(sub).isdigit():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido",
        )

    user = db.scalar(select(User).where(User.id == int(sub)))
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario no encontrado o inactivo",
        )
    return user


def get_current_user(
    db: Session = Depends(get_db),
    token: str | None = Cookie(default=None, alias=get_settings().auth_cookie_name),
) -> User:
    """Obtiene el usuario autenticado (admin o cliente) desde la cookie HttpOnly."""
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No autenticado",
        )
    return _resolve_user_from_token(db, token)


def get_optional_current_user(
    db: Session = Depends(get_db),
    token: str | None = Cookie(default=None, alias=get_settings().auth_cookie_name),
) -> User | None:
    """Devuelve el usuario autenticado si la cookie es válida, o None si es visitante."""
    if not token:
        return None
    try:
        return _resolve_user_from_token(db, token)
    except HTTPException:
        return None


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Exige que el usuario autenticado tenga rol 'admin'."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permisos de administrador requeridos",
        )
    return current_user
