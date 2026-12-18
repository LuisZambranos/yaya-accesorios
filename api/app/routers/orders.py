"""Endpoints públicos, de clientes y administrativos para solicitudes/pedidos."""

import math
import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.email_service import (
    send_admin_new_order_email,
    send_customer_order_confirmation_email,
    send_customer_order_status_email,
)
from app.core.push_service import (
    notify_admins_new_order,
    notify_customer_order_status,
)
from app.core.revalidate import trigger_catalog_revalidation
from app.core.security import get_current_user, get_optional_current_user, require_admin
from app.core.utils import normalize_phone_cl
from app.models.order import Order, OrderItem, OrderStatusHistory
from app.models.product import Product
from app.models.store_settings import StoreSettings
from app.models.user import User
from app.schemas.order import (
    OrderAdminItemOut,
    OrderAdminListResponse,
    OrderAdminOut,
    OrderAdminStatsOut,
    OrderCreate,
    OrderNotesUpdateRequest,
    OrderPublicOut,
    OrderStatus,
    OrderStatusUpdateRequest,
)

router = APIRouter(prefix="/v1/orders", tags=["orders"])
admin_router = APIRouter(prefix="/v1/admin/orders", tags=["admin-orders"])


def _load_order_by_id(db: Session, order_id: int) -> Order | None:
    return db.scalar(
        select(Order)
        .options(
            selectinload(Order.items).selectinload(OrderItem.product),
            selectinload(Order.history),
        )
        .where(Order.id == order_id)
    )


def _get_store_settings(db: Session) -> tuple[str | None, str]:
    settings_row = db.scalar(select(StoreSettings).where(StoreSettings.id == 1))
    if not settings_row:
        return None, "56912345678"
    return settings_row.contact_email, settings_row.whatsapp_phone


def _serialize_admin_order(order: Order) -> OrderAdminOut:
    items_out = [
        OrderAdminItemOut(
            id=item.id,
            product_id=item.product_id,
            product_name=item.product_name,
            product_sku=item.product_sku,
            material=item.material,
            measure_or_fit=item.measure_or_fit,
            unit_price_clp=item.unit_price_clp,
            quantity=item.quantity,
            availability_mode_snapshot=item.availability_mode_snapshot,
            image_url_snapshot=item.image_url_snapshot,
            supplier_name=item.product.supplier_name if item.product else None,
            supplier_sku=item.product.supplier_sku if item.product else None,
            supplier_url=item.product.supplier_url if item.product else None,
            supplier_note=item.product.supplier_note if item.product else None,
        )
        for item in order.items
    ]
    return OrderAdminOut(
        id=order.id,
        order_code=order.order_code,
        status=order.status,
        customer_name=order.customer_name,
        customer_email=order.customer_email,
        customer_phone=order.customer_phone,
        customer_notes=order.customer_notes,
        admin_notes=order.admin_notes,
        total_clp=order.total_clp,
        has_on_demand_items=order.has_on_demand_items,
        tracking_token=order.tracking_token,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=items_out,
        history=order.history,
    )


@router.post("", response_model=OrderPublicOut, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_current_user),
):
    """Crea una solicitud de pedido (usuario autenticado o anónimo con datos obligatorios)."""
    email = payload.customer_email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Ingresa un correo electrónico válido",
        )

    try:
        normalized_phone = normalize_phone_cl(payload.customer_phone)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc

    qty_by_product: dict[int, int] = {}
    for item in payload.items:
        qty_by_product[item.product_id] = qty_by_product.get(item.product_id, 0) + item.quantity

    product_ids = sorted(qty_by_product.keys())
    products = list(
        db.scalars(
            select(Product)
            .options(selectinload(Product.images))
            .where(Product.id.in_(product_ids))
            .order_by(Product.id)
            .with_for_update()
        )
    )
    products_map = {p.id: p for p in products}

    if len(products_map) != len(product_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Uno o más productos del carrito ya no existen",
        )

    total_clp = 0
    has_on_demand = False
    stock_changed = False
    affected_slugs: list[str] = []
    order_items_to_create: list[OrderItem] = []

    for pid in product_ids:
        product = products_map[pid]
        qty = qty_by_product[pid]
        mode = product.availability_mode or ("in_stock" if product.is_available else "out_of_stock")

        if mode == "out_of_stock" or not product.is_available:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"'{product.name}' se encuentra agotado actualmente",
            )

        if mode == "on_demand":
            if qty > 10:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Para '{product.name}' (bajo pedido) el máximo por solicitud es 10 unidades",
                )
            has_on_demand = True
        else:
            if product.available_stock < qty:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Stock insuficiente para '{product.name}' (disponible: {product.available_stock})",
                )
            product.reserved_stock += qty
            stock_changed = True
            affected_slugs.append(product.slug)
            if product.available_stock <= 0:
                product.availability_mode = "out_of_stock"
                product.is_available = False

        total_clp += product.price_clp * qty
        first_image = product.images[0].url if product.images else None

        order_items_to_create.append(
            OrderItem(
                product_id=product.id,
                product_name=product.name,
                product_sku=product.sku,
                material=product.material,
                measure_or_fit=product.measure_or_fit,
                unit_price_clp=product.price_clp,
                quantity=qty,
                availability_mode_snapshot=mode,
                image_url_snapshot=first_image,
            )
        )

    order = Order(
        order_code=f"TMP-{secrets.token_hex(6)}",
        user_id=current_user.id if current_user else None,
        customer_name=payload.customer_name.strip(),
        customer_email=email,
        customer_phone=normalized_phone,
        customer_notes=payload.customer_notes.strip() if payload.customer_notes else None,
        status="pending",
        total_clp=total_clp,
        has_on_demand_items=has_on_demand,
        tracking_token=secrets.token_urlsafe(32),
    )
    order.items = order_items_to_create
    order.history = [
        OrderStatusHistory(
            from_status=None,
            to_status="pending",
            note="Solicitud recibida desde la tienda web",
            changed_by_user_id=current_user.id if current_user else None,
        )
    ]

    db.add(order)
    db.flush()
    order.order_code = f"YAYA-{order.id:04d}"
    db.commit()

    if stock_changed:
        trigger_catalog_revalidation(slugs=affected_slugs)

    created = _load_order_by_id(db, order.id)
    if created:
        admin_email, store_phone = _get_store_settings(db)
        send_admin_new_order_email(created, admin_email)
        send_customer_order_confirmation_email(created, store_phone)
        notify_admins_new_order(db, created)

    return created


@router.get("/my", response_model=list[OrderPublicOut])
def list_my_orders(
    active_only: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Lista las solicitudes del cliente autenticado (activas o historial completo)."""
    stmt = (
        select(Order)
        .options(selectinload(Order.items), selectinload(Order.history))
        .where(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc(), Order.id.desc())
    )
    if active_only:
        stmt = stmt.where(Order.status.notin_(["completed", "cancelled"]))

    return list(db.scalars(stmt).unique())


@router.get("/track/{order_code}", response_model=OrderPublicOut)
def track_order(
    order_code: str,
    token: str | None = Query(default=None),
    current_user: User | None = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    """Consulta el estado de un pedido por su código usando token de seguimiento o sesión."""
    normalized_code = order_code.strip().upper()
    order = db.scalar(
        select(Order)
        .options(selectinload(Order.items), selectinload(Order.history))
        .where(Order.order_code == normalized_code)
    )
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Solicitud no encontrada",
        )

    has_valid_token = bool(token and secrets.compare_digest(token, order.tracking_token))
    is_owner = bool(current_user and order.user_id == current_user.id)
    is_admin = bool(current_user and current_user.role == "admin")

    if not (has_valid_token or is_owner or is_admin):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permiso para ver esta solicitud",
        )

    return order


# ==============================================================================
# Endpoints Admin (/v1/admin/orders/*)
# ==============================================================================


@admin_router.get("/stats", response_model=OrderAdminStatsOut)
def admin_orders_stats(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Conteo rápido de solicitudes por estado para KPIs y badges del panel admin."""
    rows = db.execute(
        select(Order.status, func.count(Order.id)).group_by(Order.status)
    ).all()
    counts = {row[0]: int(row[1]) for row in rows}
    active_total = sum(
        counts.get(st, 0)
        for st in ("pending", "checking_supplier", "confirmed", "in_preparation", "ready")
    )
    return OrderAdminStatsOut(
        pending=counts.get("pending", 0),
        checking_supplier=counts.get("checking_supplier", 0),
        confirmed=counts.get("confirmed", 0),
        in_preparation=counts.get("in_preparation", 0),
        ready=counts.get("ready", 0),
        completed=counts.get("completed", 0),
        cancelled=counts.get("cancelled", 0),
        active_total=active_total,
    )


@admin_router.get("", response_model=OrderAdminListResponse)
def admin_list_orders(
    status_filter: OrderStatus | None = Query(default=None, alias="status"),
    has_on_demand: bool | None = Query(default=None),
    search: str | None = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=40, ge=1, le=200),
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Lista todas las solicitudes con filtros y datos de proveedor (solo admin)."""
    filters = []
    if status_filter is not None:
        filters.append(Order.status == status_filter)
    if has_on_demand is not None:
        filters.append(Order.has_on_demand_items.is_(has_on_demand))
    if search:
        term = f"%{search.strip()}%"
        filters.append(
            Order.order_code.ilike(term)
            | Order.customer_name.ilike(term)
            | Order.customer_phone.ilike(term)
            | Order.customer_email.ilike(term)
        )

    count_stmt = select(func.count()).select_from(Order)
    if filters:
        count_stmt = count_stmt.where(*filters)
    total = db.scalar(count_stmt) or 0

    stmt = (
        select(Order)
        .options(
            selectinload(Order.items).selectinload(OrderItem.product),
            selectinload(Order.history),
        )
        .order_by(Order.created_at.desc(), Order.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    if filters:
        stmt = stmt.where(*filters)

    orders = list(db.scalars(stmt).unique())
    pages = max(1, math.ceil(total / page_size))

    return OrderAdminListResponse(
        items=[_serialize_admin_order(o) for o in orders],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@admin_router.get("/{order_id}", response_model=OrderAdminOut)
def admin_get_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Detalle completo de una solicitud incluyendo datos de proveedor."""
    order = _load_order_by_id(db, order_id)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Solicitud no encontrada",
        )
    return _serialize_admin_order(order)


@admin_router.patch("/{order_id}/status", response_model=OrderAdminOut)
def admin_update_order_status(
    order_id: int,
    payload: OrderStatusUpdateRequest,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    """Cambia el estado de una solicitud, ajusta stock físico/reservado y notifica."""
    order = _load_order_by_id(db, order_id)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Solicitud no encontrada",
        )

    prev_status = order.status
    next_status = payload.status
    if prev_status == next_status:
        return _serialize_admin_order(order)

    stock_changed = False
    affected_slugs: list[str] = []

    # Ajuste de stock físico y reservado según transición
    was_active = prev_status not in ("completed", "cancelled")
    if was_active and next_status in ("completed", "cancelled"):
        product_ids = sorted(
            {
                item.product_id
                for item in order.items
                if item.product_id is not None and item.availability_mode_snapshot == "in_stock"
            }
        )
        if product_ids:
            products = list(
                db.scalars(
                    select(Product)
                    .where(Product.id.in_(product_ids))
                    .order_by(Product.id)
                    .with_for_update()
                )
            )
            products_map = {p.id: p for p in products}

            for item in order.items:
                if (
                    item.product_id is None
                    or item.availability_mode_snapshot != "in_stock"
                    or item.product_id not in products_map
                ):
                    continue
                product = products_map[item.product_id]
                if next_status == "completed":
                    # Venta concretada: descuenta stock físico y libera reserva
                    product.stock = max(0, product.stock - item.quantity)
                    product.reserved_stock = max(0, product.reserved_stock - item.quantity)
                else:
                    # Cancelado: solo libera la reserva
                    product.reserved_stock = max(0, product.reserved_stock - item.quantity)

                if product.available_stock > 0:
                    product.availability_mode = "in_stock"
                    product.is_available = True
                else:
                    product.availability_mode = "out_of_stock"
                    product.is_available = False

                stock_changed = True
                affected_slugs.append(product.slug)

    order.status = next_status
    order.history.append(
        OrderStatusHistory(
            from_status=prev_status,
            to_status=next_status,
            note=payload.note.strip() if payload.note else None,
            changed_by_user_id=admin_user.id,
        )
    )
    db.commit()

    if stock_changed:
        trigger_catalog_revalidation(slugs=affected_slugs)

    updated = _load_order_by_id(db, order.id)
    if updated:
        if payload.notify_customer:
            _, store_phone = _get_store_settings(db)
            send_customer_order_status_email(
                updated,
                store_phone=store_phone,
                note=payload.note.strip() if payload.note else None,
            )
        notify_customer_order_status(db, updated)

    return _serialize_admin_order(updated)


@admin_router.patch("/{order_id}/notes", response_model=OrderAdminOut)
def admin_update_order_notes(
    order_id: int,
    payload: OrderNotesUpdateRequest,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Guarda notas internas privadas del administrador sobre una solicitud."""
    order = _load_order_by_id(db, order_id)
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Solicitud no encontrada",
        )

    order.admin_notes = payload.admin_notes.strip() if payload.admin_notes else None
    db.commit()
    return _serialize_admin_order(_load_order_by_id(db, order.id))
