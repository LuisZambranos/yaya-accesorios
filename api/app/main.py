"""Aplicación FastAPI principal para Accesorios Yaya."""

from fastapi import FastAPI

from app.core.config import get_settings
from app.routers import (
    ai,
    auth,
    categories,
    health,
    media,
    orders,
    products,
    push,
)
from app.routers import (
    settings as store_settings,
)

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
app.include_router(orders.router, prefix="/api")
app.include_router(orders.admin_router, prefix="/api")
app.include_router(push.router, prefix="/api")
app.include_router(store_settings.router, prefix="/api")
app.include_router(ai.router, prefix="/api")
