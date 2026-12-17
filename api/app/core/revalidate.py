"""Disparador de revalidación ISR on-demand hacia Next.js."""

import logging

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def trigger_catalog_revalidation(
    slug: str | None = None,
    slugs: list[str] | None = None,
) -> None:
    """Notifica a Next.js para invalidar caché de catálogo y detalle tras cambios."""
    settings = get_settings()
    if not settings.frontend_url or not settings.revalidate_secret:
        return

    base = settings.frontend_url.rstrip("/")
    paths = ["/"]
    if slug:
        paths.append(f"/producto/{slug}")
    if slugs:
        for item_slug in slugs:
            path = f"/producto/{item_slug}"
            if path not in paths:
                paths.append(path)

    try:
        with httpx.Client(timeout=3.0) as client:
            client.post(
                f"{base}/api-internal/revalidate",
                headers={"x-revalidate-secret": settings.revalidate_secret},
                json={"paths": paths},
            )
    except httpx.HTTPError as exc:
        # La revalidación no debe bloquear la operación principal en BD
        logger.warning("No se pudo revalidar caché Next.js (%s): %s", paths, exc)
