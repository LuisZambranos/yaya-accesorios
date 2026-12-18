"""Servicio de notificaciones Web Push (estándar VAPID vía pywebpush)."""

from datetime import UTC, datetime
import json
import logging

from pywebpush import WebPushException, webpush
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.order import Order
from app.models.push_subscription import PushSubscription
from app.models.user import User

logger = logging.getLogger(__name__)


def _format_clp(amount: int) -> str:
    return f"${amount:,.0f}".replace(",", ".")


def is_push_configured() -> bool:
    settings = get_settings()
    return bool(settings.vapid_public_key.strip() and settings.vapid_private_key.strip())


def send_push_to_subscription(
    db: Session,
    sub: PushSubscription,
    payload: dict,
) -> bool:
    """Envía una notificación Web Push a una suscripción y desactiva si expiró (404/410)."""
    settings = get_settings()
    if not is_push_configured():
        return False

    try:
        webpush(
            subscription_info={
                "endpoint": sub.endpoint,
                "keys": {
                    "p256dh": sub.p256dh,
                    "auth": sub.auth,
                },
            },
            data=json.dumps(payload),
            vapid_private_key=settings.vapid_private_key.strip(),
            vapid_claims={"sub": settings.vapid_subject.strip()},
            ttl=60 * 60 * 12,
        )
        sub.last_used_at = datetime.now(UTC)
        return True
    except WebPushException as exc:
        status_code = exc.response.status_code if exc.response is not None else None
        if status_code in (404, 410):
            sub.is_active = False
            logger.info("Suscripción push %s expirada (%s); desactivada.", sub.id, status_code)
        else:
            logger.warning("Error WebPush (%s) en suscripción %s: %s", status_code, sub.id, exc)
        return False
    except Exception as exc:
        logger.warning("Error inesperado enviando WebPush a suscripción %s: %s", sub.id, exc)
        return False


def notify_admins_new_order(db: Session, order: Order) -> int:
    """Envía notificación push a todos los dispositivos admin suscritos ante un pedido nuevo."""
    if not is_push_configured():
        return 0

    subs = list(
        db.scalars(
            select(PushSubscription)
            .join(User, User.id == PushSubscription.user_id)
            .where(
                User.role == "admin",
                User.is_active.is_(True),
                PushSubscription.is_active.is_(True),
            )
        )
    )
    if not subs:
        return 0

    total_qty = sum(item.quantity for item in order.items)
    piece_word = "pieza" if total_qty == 1 else "piezas"
    on_demand_suffix = " (incluye bajo pedido)" if order.has_on_demand_items else ""

    payload = {
        "title": f"Nueva solicitud {order.order_code}",
        "body": f"{order.customer_name} · {total_qty} {piece_word} · {_format_clp(order.total_clp)}{on_demand_suffix}",
        "url": f"/admin?tab=orders&order={order.order_code}",
        "tag": f"order-{order.order_code}",
    }

    sent = 0
    for sub in subs:
        if send_push_to_subscription(db, sub, payload):
            sent += 1
    db.commit()
    return sent
