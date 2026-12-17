"""Endpoints públicos y de clientes para crear y consultar solicitudes/pedidos."""

import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.revalidate import trigger_catalog_revalidation
from app.core.security import get_current_user, get_optional_current_user
from app.core.utils import normalize_phone_cl
from app.models.order import Order, OrderItem, OrderStatusHistory
from app.models.product import Product
from app.models.user import User
from app.schemas.order import OrderCreate, OrderPublicOut

router = APIRouter(prefix="/v1/orders", tags=["orders"])


def _load_order_by_id(db: Session, order_id: int) -> Order | None:
    return db.scalar(
        select(Order)
        .options(selectinload(Order.items), selectinload(Order.history))
        .where(Order.id == order_id)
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

    # Agrupar cantidades por product_id para evitar duplicados en el mismo pedido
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
            # Reserva stock sin descontar el inventario físico hasta concretar la venta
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
