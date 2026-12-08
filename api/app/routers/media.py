"""Endpoint para generar firmas de subida directa a Cloudinary (protegido por admin)."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.cloudinary_service import build_upload_signature
from app.core.security import require_admin
from app.models.user import User

router = APIRouter(prefix="/v1/media", tags=["media"])


class MediaSignatureRequest(BaseModel):
    folder_suffix: str | None = Field(default=None, max_length=60)


class MediaSignatureResponse(BaseModel):
    cloud_name: str
    api_key: str
    timestamp: int
    signature: str
    folder: str
    allowed_formats: str


@router.post("/signature", response_model=MediaSignatureResponse)
def create_media_signature(
    payload: MediaSignatureRequest | None = None,
    _: User = Depends(require_admin),
):
    """Firma parámetros para que el cliente suba WebP directo a Cloudinary."""
    suffix = payload.folder_suffix if payload else None
    return build_upload_signature(folder_suffix=suffix)
