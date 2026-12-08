"""Entrypoint serverless para Vercel (/api/*)."""

import sys
from pathlib import Path

# Asegura que el directorio /api esté en sys.path al ejecutarse desde la raíz en Vercel
API_DIR = Path(__file__).resolve().parent
if str(API_DIR) not in sys.path:
    sys.path.insert(0, str(API_DIR))

from app.main import app  # noqa: E402, F401
