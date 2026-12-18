"""Servicio de correo transaccional (Resend API vía httpx con fallback a consola)."""

from email.message import EmailMessage
from html import escape
import logging
import smtplib
from urllib.parse import quote

import httpx

from app.core.config import get_settings
from app.models.order import Order

logger = logging.getLogger(__name__)

STATUS_LABELS_ES: dict[str, str] = {
    "pending": "Recibida",
    "checking_supplier": "Consultando con proveedor",
    "confirmed": "Confirmado",
    "in_preparation": "En preparación",
    "ready": "Listo para entrega",
    "completed": "Realizado",
    "cancelled": "Cancelado",
}


def _format_clp(amount: int) -> str:
    return f"${amount:,.0f}".replace(",", ".")


def _build_admin_whatsapp_link(order: Order) -> str:
    digits = "".join(ch for ch in order.customer_phone if ch.isdigit())
    if not digits:
        return ""
    msg = (
        f"Hola {order.customer_name}! Te escribimos de Accesorios Yaya por tu "
        f"solicitud *{order.order_code}*."
    )
    return f"https://api.whatsapp.com/send?phone={digits}&text={quote(msg)}"


def _build_customer_whatsapp_link(store_phone: str, order: Order) -> str:
    digits = "".join(ch for ch in store_phone if ch.isdigit()) or "56912345678"
    msg = (
        f"Hola Accesorios Yaya! Consulto por mi solicitud *{order.order_code}* "
        f"({order.customer_name})."
    )
    return f"https://api.whatsapp.com/send?phone={digits}&text={quote(msg)}"


def _render_items_rows_html(order: Order) -> str:
    rows: list[str] = []
    for item in order.items:
        on_demand_badge = (
            '<span style="display:inline-block;margin-left:6px;padding:2px 8px;'
            'border-radius:999px;background:#fef3c7;color:#92400e;font-size:11px;'
            'font-weight:600;">Bajo pedido</span>'
            if item.availability_mode_snapshot == "on_demand"
            else ""
        )
        measure = f" · {escape(item.measure_or_fit)}" if item.measure_or_fit else ""
        subtotal = _format_clp(item.unit_price_clp * item.quantity)
        rows.append(
            f"""
            <tr>
              <td style="padding:10px 0;border-bottom:1px solid #f0e6e8;">
                <div style="font-weight:600;color:#592534;font-size:14px;">
                  {escape(item.product_name)}{on_demand_badge}
                </div>
                <div style="color:#7c636a;font-size:12px;margin-top:2px;">
                  SKU: {escape(item.product_sku)} · {escape(item.material)}{measure}
                </div>
              </td>
              <td style="padding:10px 8px;border-bottom:1px solid #f0e6e8;text-align:center;color:#592534;font-size:13px;">
                {item.quantity}
              </td>
              <td style="padding:10px 0;border-bottom:1px solid #f0e6e8;text-align:right;font-weight:600;color:#592534;font-size:13px;">
                {subtotal}
              </td>
            </tr>
            """
        )
    return "\n".join(rows)


def _wrap_email_layout(title: str, body_html: str) -> str:
    return f"""
    <!DOCTYPE html>
    <html lang="es">
      <body style="margin:0;padding:24px;background:#faf7f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#592534;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:24px;border:1px solid #eedfe3;overflow:hidden;">
          <div style="background:#592534;padding:20px 24px;color:#ffffff;">
            <div style="font-size:22px;font-weight:600;font-style:italic;letter-spacing:0.5px;">
              Accesorios Yaya<span style="color:#d83f7b;">.</span>
            </div>
            <div style="font-size:12px;opacity:0.85;margin-top:4px;">{escape(title)}</div>
          </div>
          <div style="padding:24px;">
            {body_html}
          </div>
        </div>
      </body>
    </html>
    """


def _send_via_smtp(recipient: str, subject: str, html: str) -> bool:
    settings = get_settings()
    if not settings.smtp_user.strip() or not settings.smtp_password.strip():
        logger.warning("SMTP seleccionado pero faltan SMTP_USER o SMTP_PASSWORD")
        return False

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.email_from or f"Accesorios Yaya <{settings.smtp_user.strip()}>"
    msg["To"] = recipient
    msg.set_content("Tu cliente de correo no soporta HTML. Revisa tu solicitud en la tienda.")
    msg.add_alternative(html, subtype="html")

    password = settings.smtp_password.replace(" ", "").strip()
    try:
        if settings.smtp_port == 465:
            with smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=8) as server:
                server.login(settings.smtp_user.strip(), password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=8) as server:
                server.starttls()
                server.login(settings.smtp_user.strip(), password)
                server.send_message(msg)
        return True
    except Exception as exc:
        logger.warning("Error SMTP enviando correo a %s: %s", recipient, exc)
        return False


def send_email(to: str, subject: str, html: str) -> bool:
    """Envía un correo usando SMTP (Gmail), Resend API o consola en desarrollo."""
    recipient = to.strip()
    if not recipient:
        return False

    settings = get_settings()
    provider = settings.email_provider.strip().lower()

    if provider == "smtp":
        return _send_via_smtp(recipient, subject, html)

    if provider != "resend" or not settings.resend_api_key.strip():
        logger.info(
            "[EMAIL CONSOLE] Para: %s | Asunto: %s",
            recipient,
            subject,
        )
        return True

    try:
        with httpx.Client(timeout=6.0) as client:
            res = client.post(
                "https://api.resend.com/emails",
                headers={
                    "Authorization": f"Bearer {settings.resend_api_key.strip()}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": settings.email_from,
                    "to": [recipient],
                    "subject": subject,
                    "html": html,
                },
            )
            if res.status_code >= 400:
                logger.warning(
                    "Resend error (%s) enviando a %s: %s",
                    res.status_code,
                    recipient,
                    res.text,
                )
                return False
            return True
    except httpx.HTTPError as exc:
        logger.warning("Error HTTP enviando correo a %s: %s", recipient, exc)
        return False


def send_admin_new_order_email(order: Order, admin_email: str | None) -> None:
    """Notifica al administrador que ingresó una nueva solicitud web."""
    settings = get_settings()
    target = (admin_email or settings.admin_notification_email or "").strip()
    if not target:
        logger.info(
            "Sin correo admin configurado para notificar solicitud %s",
            order.order_code,
        )
        return

    base_url = settings.frontend_url.rstrip("/")
    admin_url = f"{base_url}/admin?tab=orders&order={quote(order.order_code)}"
    wa_url = _build_admin_whatsapp_link(order)

    notes_html = (
        f'<p style="margin:8px 0 0;padding:10px 12px;background:#faf7f5;border-radius:12px;font-size:13px;">'
        f"<strong>Notas del cliente:</strong> {escape(order.customer_notes)}</p>"
        if order.customer_notes
        else ""
    )
    on_demand_banner = (
        '<div style="margin:14px 0;padding:10px 14px;background:#fef3c7;color:#92400e;border-radius:12px;font-size:12px;font-weight:600;">'
        "Esta solicitud incluye piezas Bajo pedido (requiere consulta con proveedor)."
        "</div>"
        if order.has_on_demand_items
        else ""
    )

    body = f"""
      <h2 style="margin:0 0 6px;font-size:22px;color:#592534;">Nueva solicitud {escape(order.order_code)}</h2>
      <p style="margin:0 0 16px;color:#7c636a;font-size:13px;">
        Ingresó una nueva solicitud desde la tienda web.
      </p>

      <div style="background:#faf7f5;border-radius:14px;padding:14px 16px;font-size:13px;line-height:1.6;">
        <div><strong>Cliente:</strong> {escape(order.customer_name)}</div>
        <div><strong>WhatsApp:</strong> {escape(order.customer_phone)}</div>
        <div><strong>Correo:</strong> {escape(order.customer_email)}</div>
        {notes_html}
      </div>

      {on_demand_banner}

      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <thead>
          <tr>
            <th style="text-align:left;font-size:11px;text-transform:uppercase;color:#7c636a;padding-bottom:6px;border-bottom:1px solid #e7d7dc;">Joya</th>
            <th style="text-align:center;font-size:11px;text-transform:uppercase;color:#7c636a;padding-bottom:6px;border-bottom:1px solid #e7d7dc;">Cant.</th>
            <th style="text-align:right;font-size:11px;text-transform:uppercase;color:#7c636a;padding-bottom:6px;border-bottom:1px solid #e7d7dc;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {_render_items_rows_html(order)}
        </tbody>
      </table>

      <div style="margin-top:16px;text-align:right;font-size:18px;font-weight:700;color:#d83f7b;">
        Total estimado: {_format_clp(order.total_clp)}
      </div>

      <div style="margin-top:22px;">
        <a href="{escape(admin_url)}" style="display:inline-block;background:#592534;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;margin-right:8px;">
          Abrir en Panel Admin
        </a>
        {f'<a href="{escape(wa_url)}" style="display:inline-block;background:#faf7f5;color:#592534;border:1px solid #e7d7dc;text-decoration:none;padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;">Responder por WhatsApp</a>' if wa_url else ''}
      </div>
    """

    subject = f"Nueva solicitud {order.order_code} — {order.customer_name} ({_format_clp(order.total_clp)})"
    send_email(target, subject, _wrap_email_layout("Notificación de nueva solicitud", body))


def send_customer_order_confirmation_email(order: Order, store_phone: str) -> None:
    """Envía comprobante al cliente con enlace de seguimiento y botón WhatsApp."""
    settings = get_settings()
    base_url = settings.frontend_url.rstrip("/")
    track_url = f"{base_url}/pedido/{quote(order.order_code)}?token={quote(order.tracking_token)}"
    wa_url = _build_customer_whatsapp_link(store_phone, order)

    body = f"""
      <h2 style="margin:0 0 6px;font-size:22px;color:#592534;">¡Recibimos tu solicitud {escape(order.order_code)}!</h2>
      <p style="margin:0 0 16px;color:#7c636a;font-size:13px;">
        Hola {escape(order.customer_name)}, gracias por elegir Accesorios Yaya. Revisaremos tu solicitud y te confirmaremos a la brevedad.
      </p>

      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr>
            <th style="text-align:left;font-size:11px;text-transform:uppercase;color:#7c636a;padding-bottom:6px;border-bottom:1px solid #e7d7dc;">Joya</th>
            <th style="text-align:center;font-size:11px;text-transform:uppercase;color:#7c636a;padding-bottom:6px;border-bottom:1px solid #e7d7dc;">Cant.</th>
            <th style="text-align:right;font-size:11px;text-transform:uppercase;color:#7c636a;padding-bottom:6px;border-bottom:1px solid #e7d7dc;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {_render_items_rows_html(order)}
        </tbody>
      </table>

      <div style="margin-top:16px;text-align:right;font-size:18px;font-weight:700;color:#d83f7b;">
        Total estimado: {_format_clp(order.total_clp)}
      </div>

      <div style="margin-top:22px;">
        <a href="{escape(track_url)}" style="display:inline-block;background:#592534;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;margin-right:8px;">
          Ver estado de mi solicitud
        </a>
        <a href="{escape(wa_url)}" style="display:inline-block;background:#faf7f5;color:#592534;border:1px solid #e7d7dc;text-decoration:none;padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;">
          Consultar por WhatsApp
        </a>
      </div>
    """

    subject = f"Confirmación de solicitud {order.order_code} — Accesorios Yaya"
    send_email(order.customer_email, subject, _wrap_email_layout("Comprobante de solicitud", body))


def send_customer_order_status_email(
    order: Order,
    store_phone: str,
    note: str | None = None,
) -> None:
    """Notifica al cliente una actualización en el estado de su solicitud."""
    settings = get_settings()
    base_url = settings.frontend_url.rstrip("/")
    track_url = f"{base_url}/pedido/{quote(order.order_code)}?token={quote(order.tracking_token)}"
    wa_url = _build_customer_whatsapp_link(store_phone, order)
    status_label = STATUS_LABELS_ES.get(order.status, order.status)

    note_block = (
        f'<div style="margin:14px 0;padding:12px 14px;background:#faf7f5;border-radius:12px;font-size:13px;">'
        f"<strong>Mensaje de la tienda:</strong> {escape(note)}</div>"
        if note
        else ""
    )

    body = f"""
      <h2 style="margin:0 0 6px;font-size:22px;color:#592534;">Actualización de tu solicitud {escape(order.order_code)}</h2>
      <p style="margin:0 0 14px;color:#7c636a;font-size:13px;">
        Hola {escape(order.customer_name)}, tu solicitud cambió al estado:
      </p>

      <div style="display:inline-block;padding:8px 16px;border-radius:999px;background:#592534;color:#ffffff;font-size:13px;font-weight:600;">
        {escape(status_label)}
      </div>

      {note_block}

      <div style="margin-top:22px;">
        <a href="{escape(track_url)}" style="display:inline-block;background:#592534;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;margin-right:8px;">
          Ver seguimiento
        </a>
        <a href="{escape(wa_url)}" style="display:inline-block;background:#faf7f5;color:#592534;border:1px solid #e7d7dc;text-decoration:none;padding:12px 18px;border-radius:999px;font-size:13px;font-weight:600;">
          Escribir por WhatsApp
        </a>
      </div>
    """

    subject = f"Tu solicitud {order.order_code} está '{status_label}' — Accesorios Yaya"
    send_email(order.customer_email, subject, _wrap_email_layout("Actualización de solicitud", body))
