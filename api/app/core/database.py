"""Configuración de SQLAlchemy 2.0 (NullPool en producción serverless)."""

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import get_settings

settings = get_settings()

# En producción serverless (Vercel + Neon), NullPool evita mantener conexiones colgadas
# entre invocaciones efímeras y delega el pooling al pooler de Neon.
engine_kwargs: dict = {
    "pool_pre_ping": True,
}
if settings.is_production:
    engine_kwargs["poolclass"] = NullPool

engine = create_engine(settings.normalized_database_url, **engine_kwargs)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


def get_db() -> Generator[Session, None, None]:
    """Dependencia FastAPI que entrega una sesión de base de datos por request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
