"""Configuración editable de la tienda (WhatsApp, correo de contacto, nombre)."""

import re

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.revalidate import trigger_catalog_revalidation
from app.core.security import require_admin
from app.models.store_settings import StoreSettings
from app.models.user import User

router = APIRouter(prefix="/v1/settings", tags=["settings"])


class StoreSettingsOut(BaseModel):
    store_name: str
    whatsapp_phone: str
    contact_email: str | None = None

    model_config = {"from_attributes": True}


class StoreSettingsUpdate(BaseModel):
    store_name: str | None = Field(default=None, min_length=2, max_length=120)
    whatsapp_phone: str | None = Field(default=None, min_length=8, max_length=32)
    contact_email: str | None = Field(default=None, max_length=255)

    @field_validator("whatsapp_phone")
    @classmethod
    def normalize_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        digits = re.sub(r"\D+", "", value)
        if len(digits) < 8 or len(digits) > 15:
            raise ValueError("El WhatsApp debe tener entre 8 y 15 dígitos (ej. 56912345678)")
        return digits


def _get_or_create_settings(db: Session) -> StoreSettings:
    settings = db.scalar(select(StoreSettings).where(StoreSettings.id == 1))
    if not settings:
        settings = StoreSettings(id=1)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.get("", response_model=StoreSettingsOut)
def get_store_settings(db: Session = Depends(get_db)):
    """Devuelve la configuración pública de contacto de la tienda."""
    return _get_or_create_settings(db)


@router.patch("", response_model=StoreSettingsOut)
def update_store_settings(
    payload: StoreSettingsUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Actualiza nombre, WhatsApp y correo de contacto desde el panel /admin."""
    settings = _get_or_create_settings(db)

    if payload.store_name is not None:
        settings.store_name = payload.store_name.strip()
    if payload.whatsapp_phone is not None:
        settings.whatsapp_phone = payload.whatsapp_phone
    if payload.contact_email is not None:
        email = payload.contact_email.strip()
        if email and "@" not in email:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Ingresa un correo electrónico válido",
            )
        settings.contact_email = email or None

    db.commit()
    db.refresh(settings)
    trigger_catalog_revalidation()
    return settings
