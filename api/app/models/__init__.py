"""Exporta todos los modelos para que Alembic los detecte automáticamente."""

from app.models.base import Base
from app.models.category import Category
from app.models.order import Order, OrderItem, OrderStatusHistory
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.push_subscription import PushSubscription
from app.models.store_settings import StoreSettings
from app.models.user import User
from app.models.user_session import UserSession

__all__ = [
    "Base",
    "User",
    "UserSession",
    "Category",
    "Product",
    "ProductImage",
    "StoreSettings",
    "Order",
    "OrderItem",
    "OrderStatusHistory",
    "PushSubscription",
]
