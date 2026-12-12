"""Modelo de configuración general de la tienda (editable desde /admin)."""

from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class StoreSettings(Base):
    __tablename__ = "store_settings"

    id: Mapped[int] = mapped_column(primary_key=True, default=1)
    store_name: Mapped[str] = mapped_column(
        String(120), default="Accesorios Yaya", server_default="Accesorios Yaya", nullable=False
    )
    whatsapp_phone: Mapped[str] = mapped_column(
        String(32), default="56912345678", server_default="56912345678", nullable=False
    )
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
