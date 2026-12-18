"""Endpoints de suscripción y prueba para Web Push (Admin primero)."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Header, HTTPException, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.push_service import is_push_configured, send_push_to_subscription
from app.core.security import require_admin
from app.models.push_subscription import PushSubscription
from app.models.user import User

router = APIRouter(prefix="/v1/push", tags=["push"])


class PushKeysIn(BaseModel):
    p256dh: str = Field(min_length=10, max_length=500)
    auth: str = Field(min_length=6, max_length=500)


class PushSubscribeRequest(BaseModel):
    endpoint: str = Field(min_length=15, max_length=2000)
    keys: PushKeysIn


class PushUnsubscribeRequest(BaseModel):
    endpoint: str = Field(min_length=15, max_length=2000)


@router.get("/vapid-public-key")
def get_vapid_public_key():
    """Devuelve la clave pública VAPID para suscribir el navegador al Service Worker."""
    settings = get_settings()
    return {
        "enabled": is_push_configured(),
        "public_key": settings.vapid_public_key.strip() if is_push_configured() else None,
    }


@router.post("/subscribe", status_code=status.HTTP_201_CREATED)
def subscribe_push(
    payload: PushSubscribeRequest,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
    user_agent: str | None = Header(default=None),
):
    """Guarda o reactiva la suscripción Web Push del dispositivo actual del administrador."""
    if not is_push_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Las claves VAPID de notificaciones aún no están configuradas en el servidor",
        )

    endpoint = payload.endpoint.strip()
    existing = db.scalar(
        select(PushSubscription).where(PushSubscription.endpoint == endpoint)
    )
    if existing:
        existing.user_id = admin_user.id
        existing.p256dh = payload.keys.p256dh.strip()
        existing.auth = payload.keys.auth.strip()
        existing.user_agent = user_agent[:255] if user_agent else existing.user_agent
        existing.is_active = True
        existing.last_used_at = datetime.now(UTC)
    else:
        existing = PushSubscription(
            user_id=admin_user.id,
            endpoint=endpoint,
            p256dh=payload.keys.p256dh.strip(),
            auth=payload.keys.auth.strip(),
            user_agent=user_agent[:255] if user_agent else None,
            is_active=True,
        )
        db.add(existing)

    db.commit()
    return {"status": "subscribed"}


@router.delete("/unsubscribe", status_code=status.HTTP_204_NO_CONTENT)
def unsubscribe_push(
    payload: PushUnsubscribeRequest,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    """Desactiva la suscripción Web Push del dispositivo indicado."""
    sub = db.scalar(
        select(PushSubscription).where(
            PushSubscription.endpoint == payload.endpoint.strip(),
            PushSubscription.user_id == admin_user.id,
        )
    )
    if sub:
        sub.is_active = False
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/test")
def send_test_push(
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    """Envía una notificación push de prueba a los dispositivos activos del admin."""
    if not is_push_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Faltan claves VAPID en el servidor",
        )

    subs = list(
        db.scalars(
            select(PushSubscription).where(
                PushSubscription.user_id == admin_user.id,
                PushSubscription.is_active.is_(True),
            )
        )
    )
    if not subs:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No hay dispositivos suscritos todavía. Activa las notificaciones primero.",
        )

    sent = 0
    for sub in subs:
        if send_push_to_subscription(
            db,
            sub,
            {
                "title": "Accesorios Yaya · Prueba",
                "body": "¡Listo! Así recibirás cada nueva solicitud de tus clientas.",
                "url": "/admin?tab=orders",
                "tag": "yaya-test",
            },
        ):
            sent += 1
    db.commit()
    return {"sent": sent}
