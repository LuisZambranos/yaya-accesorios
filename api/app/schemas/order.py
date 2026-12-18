"""Esquemas Pydantic v2 para pedidos/solicitudes, ítems, historial y panel admin."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

OrderStatus = Literal[
    "pending",
    "checking_supplier",
    "confirmed",
    "in_preparation",
    "ready",
    "completed",
    "cancelled",
]


class OrderItemIn(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(ge=1, le=20)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=160)
    customer_email: str = Field(min_length=5, max_length=255)
    customer_phone: str = Field(min_length=7, max_length=32)
    customer_notes: str | None = Field(default=None, max_length=1000)
    items: list[OrderItemIn] = Field(min_length=1, max_length=50)


class OrderItemOut(BaseModel):
    id: int
    product_id: int | None
    product_name: str
    product_sku: str
    material: str
    measure_or_fit: str | None
    unit_price_clp: int
    quantity: int
    availability_mode_snapshot: str
    image_url_snapshot: str | None

    model_config = {"from_attributes": True}


class OrderAdminItemOut(OrderItemOut):
    supplier_name: str | None = None
    supplier_sku: str | None = None
    supplier_url: str | None = None
    supplier_note: str | None = None


class OrderStatusHistoryOut(BaseModel):
    id: int
    from_status: str | None
    to_status: str
    note: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class OrderPublicOut(BaseModel):
    id: int
    order_code: str
    status: str
    customer_name: str
    customer_email: str
    customer_phone: str
    customer_notes: str | None
    total_clp: int
    has_on_demand_items: bool
    tracking_token: str
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemOut] = []
    history: list[OrderStatusHistoryOut] = []

    model_config = {"from_attributes": True}


class OrderAdminOut(OrderPublicOut):
    admin_notes: str | None = None
    items: list[OrderAdminItemOut] = []


class OrderAdminListResponse(BaseModel):
    items: list[OrderAdminOut]
    total: int
    page: int
    page_size: int
    pages: int


class OrderAdminStatsOut(BaseModel):
    pending: int = 0
    checking_supplier: int = 0
    confirmed: int = 0
    in_preparation: int = 0
    ready: int = 0
    completed: int = 0
    cancelled: int = 0
    active_total: int = 0


class OrderStatusUpdateRequest(BaseModel):
    status: OrderStatus
    note: str | None = Field(default=None, max_length=500)
    notify_customer: bool = False


class OrderNotesUpdateRequest(BaseModel):
    admin_notes: str | None = Field(default=None, max_length=2000)
