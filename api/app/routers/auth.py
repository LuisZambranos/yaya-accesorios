"""Endpoints de autenticación unificada (admin y clientes) con refresh token rotativo."""

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException, Response, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import (
    clear_auth_cookies,
    create_access_token,
    generate_refresh_token,
    get_current_user,
    hash_password,
    hash_refresh_token,
    set_auth_cookies,
    verify_password,
)
from app.core.utils import normalize_phone_cl
from app.models.order import Order
from app.models.user import User
from app.models.user_session import UserSession
from app.schemas.auth import LoginRequest, RegisterRequest, UserOut, UserUpdateRequest

router = APIRouter(prefix="/v1/auth", tags=["auth"])


def _issue_session(
    db: Session,
    response: Response,
    user: User,
    user_agent: str | None,
) -> None:
    """Crea una sesión persistente en BD y emite cookies HttpOnly de acceso y refresh."""
    settings = get_settings()
    now = datetime.now(UTC)
    raw_refresh = generate_refresh_token()

    session = UserSession(
        user_id=user.id,
        token_hash=hash_refresh_token(raw_refresh),
        user_agent=user_agent[:255] if user_agent else None,
        expires_at=now + timedelta(days=settings.jwt_refresh_expire_days),
        last_used_at=now,
    )
    db.add(session)
    db.commit()

    access_token = create_access_token(user_id=user.id, role=user.role)
    set_auth_cookies(response, access_token=access_token, refresh_token=raw_refresh)


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
    user_agent: str | None = Header(default=None),
):
    """Registra una nueva cuenta de cliente e inicia sesión automáticamente."""
    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Ingresa un correo electrónico válido",
        )

    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una cuenta registrada con este correo",
        )

    try:
        normalized_phone = normalize_phone_cl(payload.phone)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        role="customer",
        full_name=payload.full_name.strip(),
        phone=normalized_phone,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Vincular automáticamente solicitudes anónimas previas con este mismo correo
    db.execute(
        update(Order)
        .where(Order.user_id.is_(None), Order.customer_email == email)
        .values(user_id=user.id)
    )
    db.commit()

    _issue_session(db, response, user, user_agent)
    return user


@router.post("/login", response_model=UserOut)
def login(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
    user_agent: str | None = Header(default=None),
):
    """Autentica a un usuario (admin o cliente) y emite cookies de sesión persistente."""
    email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Tu cuenta se encuentra desactivada",
        )

    # Si un cliente hizo solicitudes como anónimo con su correo, vincularlas al iniciar sesión
    if user.role == "customer":
        db.execute(
            update(Order)
            .where(Order.user_id.is_(None), Order.customer_email == email)
            .values(user_id=user.id)
        )
        db.commit()

    _issue_session(db, response, user, user_agent)
    return user


@router.post("/refresh", response_model=UserOut)
def refresh_session(
    response: Response,
    db: Session = Depends(get_db),
    refresh_token: str | None = Cookie(default=None, alias=get_settings().refresh_cookie_name),
    user_agent: str | None = Header(default=None),
):
    """Rota el refresh token (sliding session) y emite un nuevo access token."""
    if not refresh_token:
        clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesión expirada",
        )

    now = datetime.now(UTC)
    token_hash = hash_refresh_token(refresh_token)
    session = db.scalar(select(UserSession).where(UserSession.token_hash == token_hash))

    if not session:
        clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesión inválida",
        )

    # Si un token ya revocado vuelve a usarse, revoca todas las sesiones activas por seguridad
    if session.revoked_at is not None:
        db.execute(
            update(UserSession)
            .where(UserSession.user_id == session.user_id, UserSession.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        db.commit()
        clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesión revocada por seguridad",
        )

    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)

    if expires_at <= now:
        session.revoked_at = now
        db.commit()
        clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesión expirada",
        )

    user = db.scalar(select(User).where(User.id == session.user_id))
    if not user or not user.is_active:
        session.revoked_at = now
        db.commit()
        clear_auth_cookies(response)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario no disponible",
        )

    # Rotación: revocar el token actual y emitir uno nuevo (ventana deslizante)
    session.revoked_at = now
    session.last_used_at = now
    _issue_session(db, response, user, user_agent)
    return user


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    """Devuelve el usuario autenticado actual (admin o cliente)."""
    return current_user


@router.patch("/me", response_model=UserOut)
def update_me(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permite al usuario autenticado actualizar su nombre o teléfono."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        try:
            current_user.phone = normalize_phone_cl(payload.phone)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=str(exc),
            ) from exc

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    db: Session = Depends(get_db),
    refresh_token: str | None = Cookie(default=None, alias=get_settings().refresh_cookie_name),
):
    """Cierra la sesión actual revocando el refresh token en BD y borrando cookies."""
    if refresh_token:
        token_hash = hash_refresh_token(refresh_token)
        session = db.scalar(select(UserSession).where(UserSession.token_hash == token_hash))
        if session and session.revoked_at is None:
            session.revoked_at = datetime.now(UTC)
            db.commit()

    clear_auth_cookies(response)


@router.post("/logout-all", status_code=status.HTTP_204_NO_CONTENT)
def logout_all(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Revoca todas las sesiones activas del usuario en todos sus dispositivos."""
    now = datetime.now(UTC)
    db.execute(
        update(UserSession)
        .where(UserSession.user_id == current_user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.commit()
    clear_auth_cookies(response)
