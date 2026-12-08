"""Utilidades compartidas del backend (normalización de slugs)."""

import re
import unicodedata


def slugify(text: str) -> str:
    """Convierte un texto en slug URL-safe (ej. 'Aros Baño de Oro' -> 'aros-bano-de-oro')."""
    normalized = unicodedata.normalize("NFKD", text)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii").lower()
    cleaned = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    return cleaned or "item"
