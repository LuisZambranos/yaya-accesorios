"""Configuración centralizada del backend mediante variables de entorno."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV_FILE = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    """Variables de entorno del backend FastAPI."""

    app_name: str = "Accesorios Yaya API"
    environment: str = "development"  # development | production | test
    database_url: str = "postgresql+psycopg://yaya:yaya_dev@localhost:5432/yaya_db"

    # Seguridad JWT (cookie HttpOnly)
    jwt_secret_key: str = "dev-secret-cambia-esto-en-produccion-min-32-chars"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 días
    auth_cookie_name: str = "yaya_admin_token"

    # Cloudinary (subida directa firmada + borrado sincronizado)
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""
    cloudinary_folder: str = "yaya-accesorios"

    # Revalidación ISR on-demand en Next.js
    frontend_url: str = "http://127.0.0.1:3000"
    revalidate_secret: str = "dev-revalidate-secret"

    # Google AI Studio (Gemini) para redactar descripciones de joyas desde /admin
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"

    model_config = SettingsConfigDict(
        env_file=(ROOT_ENV_FILE, ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def normalized_database_url(self) -> str:
        """Normaliza URLs de Neon/PostgreSQL para usar el driver psycopg v3."""
        url = self.database_url.strip()
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://"):
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
