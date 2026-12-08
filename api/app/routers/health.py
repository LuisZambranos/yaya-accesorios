"""Endpoint de verificación de salud del servicio y conexión a PostgreSQL."""

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db

router = APIRouter(prefix="/v1", tags=["health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    """Verifica que FastAPI responda y que PostgreSQL acepte consultas."""
    settings = get_settings()
    try:
        db.execute(text("SELECT 1"))
        return {
            "status": "ok",
            "service": settings.app_name,
            "environment": settings.environment,
            "database": "connected",
        }
    except SQLAlchemyError as exc:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "error",
                "service": settings.app_name,
                "environment": settings.environment,
                "database": "disconnected",
                "detail": str(exc.__class__.__name__),
            },
        )
