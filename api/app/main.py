"""Aplicación FastAPI principal para Accesorios Yaya."""

from fastapi import FastAPI

from app.core.config import get_settings
from app.routers import auth, categories, health, media, products

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.2.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

app.include_router(health.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(categories.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(media.router, prefix="/api")
