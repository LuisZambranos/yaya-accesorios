"""Endpoint de asistencia con Gemini AI Studio para redactar descripciones de joyas."""

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import get_settings
from app.core.security import require_admin
from app.models.user import User

router = APIRouter(prefix="/v1/ai", tags=["ai"])


class DescribeProductRequest(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    material: str = Field(min_length=2, max_length=100)
    category_name: str | None = Field(default=None, max_length=100)


class DescribeProductResponse(BaseModel):
    description: str


@router.post("/describe-product", response_model=DescribeProductResponse)
def describe_product(
    payload: DescribeProductRequest,
    _: User = Depends(require_admin),
):
    """Genera una descripción elegante y breve usando Gemini AI Studio (solo admin)."""
    settings = get_settings()
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Falta configurar GEMINI_API_KEY en el servidor.",
        )

    cat_part = f" en la categoría {payload.category_name}" if payload.category_name else ""
    prompt = (
        "Eres redactora de una boutique minimalista de joyería llamada Accesorios Yaya. "
        f"Escribe una descripción breve, elegante y vendedora en español para la joya "
        f"'{payload.name}'{cat_part}, elaborada en '{payload.material}'. "
        "Reglas: máximo 2 oraciones (máx. 220 caracteres), tono cálido y femenino, "
        "destaca comodidad, brillo y versatilidad (ideal para uso diario o regalo). "
        "No incluyas precios, comillas ni hashtags."
    )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent"
    )

    try:
        with httpx.Client(timeout=15.0) as client:
            res = client.post(
                url,
                headers={"x-goog-api-key": api_key},
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"temperature": 0.7, "maxOutputTokens": 140},
                },
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="No se pudo conectar con Gemini AI Studio.",
        ) from exc

    if res.status_code >= 400:
        detail = "Error generando texto con Gemini."
        try:
            err_msg = res.json().get("error", {}).get("message")
            if err_msg:
                detail = f"Gemini ({res.status_code}): {err_msg}"
        except ValueError:
            pass
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=detail)

    data = res.json()
    candidates = data.get("candidates") or []
    parts = (candidates[0].get("content", {}).get("parts") or []) if candidates else []
    text = (parts[0].get("text") or "").strip() if parts else ""

    if not text:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini no devolvió texto. Intenta nuevamente.",
        )

    return DescribeProductResponse(description=text)
