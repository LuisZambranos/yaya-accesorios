"""Firma segura de subida directa a Cloudinary y borrado sincronizado de assets."""

import hashlib
import logging
import time

import httpx
from fastapi import HTTPException, status

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def _sign_params(params: dict[str, str | int], api_secret: str) -> str:
    """Genera firma SHA-1 oficial de Cloudinary para parámetros ordenados."""
    sorted_pairs = "&".join(f"{key}={params[key]}" for key in sorted(params))
    to_sign = f"{sorted_pairs}{api_secret}"
    return hashlib.sha1(to_sign.encode("utf-8")).hexdigest()


def build_upload_signature(folder_suffix: str | None = None) -> dict:
    """Devuelve firma y metadatos para subir directo desde el navegador a Cloudinary."""
    settings = get_settings()
    cloud_name = settings.cloudinary_cloud_name.strip()
    api_key = settings.cloudinary_api_key.strip()
    api_secret = settings.cloudinary_api_secret.strip()

    missing = [
        name
        for name, val in (
            ("CLOUDINARY_CLOUD_NAME", cloud_name),
            ("CLOUDINARY_API_KEY", api_key),
            ("CLOUDINARY_API_SECRET", api_secret),
        )
        if not val
    ]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Faltan variables de Cloudinary en el servidor: {', '.join(missing)}",
        )

    timestamp = int(time.time())
    base_folder = settings.cloudinary_folder.strip() or "yaya-accesorios"
    folder = (
        f"{base_folder}/{folder_suffix.strip('/')}"
        if folder_suffix
        else base_folder
    )
    allowed_formats = "webp,jpg,jpeg,png"

    params_to_sign = {
        "allowed_formats": allowed_formats,
        "folder": folder,
        "timestamp": timestamp,
    }
    signature = _sign_params(params_to_sign, api_secret)

    return {
        "cloud_name": cloud_name,
        "api_key": api_key,
        "timestamp": timestamp,
        "signature": signature,
        "folder": folder,
        "allowed_formats": allowed_formats,
    }


def delete_cloudinary_assets(public_ids: list[str]) -> None:
    """Elimina imágenes en Cloudinary por public_id para evitar archivos huérfanos."""
    if not public_ids:
        return

    settings = get_settings()
    if (
        not settings.cloudinary_cloud_name
        or not settings.cloudinary_api_key
        or not settings.cloudinary_api_secret
    ):
        logger.warning("Cloudinary no configurado; omitiendo borrado de %s", public_ids)
        return

    url = f"https://api.cloudinary.com/v1_1/{settings.cloudinary_cloud_name}/image/destroy"
    timestamp = int(time.time())

    with httpx.Client(timeout=8.0) as client:
        for public_id in public_ids:
            if not public_id:
                continue
            signature = _sign_params(
                {"public_id": public_id, "timestamp": timestamp},
                settings.cloudinary_api_secret,
            )
            try:
                client.post(
                    url,
                    data={
                        "public_id": public_id,
                        "timestamp": timestamp,
                        "api_key": settings.cloudinary_api_key,
                        "signature": signature,
                    },
                )
            except httpx.HTTPError as exc:
                logger.warning("Error borrando %s en Cloudinary: %s", public_id, exc)
