"""Utilidades compartidas del backend (normalización de slugs y teléfonos)."""

import re
import unicodedata


def slugify(text: str) -> str:
    """Convierte un texto en slug URL-safe (ej. 'Aros Baño de Oro' -> 'aros-bano-de-oro')."""
    normalized = unicodedata.normalize("NFKD", text)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii").lower()
    cleaned = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
    return cleaned or "item"


def normalize_phone_cl(raw_phone: str) -> str:
    """Normaliza un teléfono al formato E.164 asegurando prefijo +56 por defecto.

    Ejemplos:
      '9 1234 5678'    -> '+56912345678'
      '0912345678'     -> '+56912345678'
      '56912345678'    -> '+56912345678'
      '+56 9 12345678' -> '+56912345678'
    """
    cleaned = re.sub(r"[\s\-().]+", "", raw_phone.strip())
    if not cleaned:
        raise ValueError("El número de teléfono es obligatorio")

    if cleaned.startswith("00"):
        cleaned = "+" + cleaned[2:]

    if cleaned.startswith("+"):
        digits = re.sub(r"\D+", "", cleaned[1:])
        if digits.startswith("560") and len(digits) == 12:
            digits = "56" + digits[3:]
    else:
        digits = re.sub(r"\D+", "", cleaned)
        if digits.startswith("56") and len(digits) >= 11:
            if digits.startswith("560") and len(digits) == 12:
                digits = "56" + digits[3:]
        elif digits.startswith("0"):
            digits = "56" + digits.lstrip("0")
        else:
            digits = "56" + digits

    if digits.startswith("56"):
        if len(digits) != 11:
            raise ValueError(
                "Ingresa un número chileno válido de 9 dígitos (ej. +56 9 1234 5678 o 9 1234 5678)"
            )
    elif not (8 <= len(digits) <= 15):
        raise ValueError("Ingresa un número de teléfono válido")

    return f"+{digits}"
