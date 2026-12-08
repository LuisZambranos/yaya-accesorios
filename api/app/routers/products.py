"""CRUD de productos con paginación, filtros y borrado sincronizado en Cloudinary."""

import math

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.cloudinary_service import delete_cloudinary_assets
from app.core.database import get_db
from app.core.revalidate import trigger_catalog_revalidation
from app.core.security import require_admin
from app.core.utils import slugify
from app.models.category import Category
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.user import User
from app.schemas.catalog import (
    ProductAvailabilityUpdate,
    ProductCreate,
    ProductListResponse,
    ProductOut,
    ProductUpdate,
)

router = APIRouter(prefix="/v1/products", tags=["products"])


def _unique_product_slug(db: Session, base_text: str, exclude_id: int | None = None) -> str:
    """Genera un slug único agregando sufijo numérico si ya existe."""
    base_slug = slugify(base_text)
    candidate = base_slug
    counter = 2

    while True:
        query = select(Product.id).where(Product.slug == candidate)
        if exclude_id is not None:
            query = query.where(Product.id != exclude_id)
        if db.scalar(query) is None:
            return candidate
        candidate = f"{base_slug}-{counter}"
        counter += 1


def _load_product(db: Session, product_id: int) -> Product | None:
    return db.scalar(
        select(Product)
        .options(joinedload(Product.category), selectinload(Product.images))
        .where(Product.id == product_id)
    )


@router.get("", response_model=ProductListResponse)
def list_products(
    category: str | None = Query(default=None, description="Slug de categoría"),
    material: str | None = Query(default=None, description="Material exacto o parcial"),
    available_only: bool = Query(default=False),
    search: str | None = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=24, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Lista productos con filtros y paginación."""
    filters = []
    if category:
        filters.append(Product.category.has(Category.slug == category.strip().lower()))
    if material:
        filters.append(Product.material.ilike(f"%{material.strip()}%"))
    if available_only:
        filters.append(Product.is_available.is_(True))
    if search:
        term = f"%{search.strip()}%"
        filters.append(Product.name.ilike(term) | Product.material.ilike(term))

    count_stmt = select(func.count()).select_from(Product)
    if filters:
        count_stmt = count_stmt.where(*filters)
    total = db.scalar(count_stmt) or 0

    stmt = (
        select(Product)
        .options(joinedload(Product.category), selectinload(Product.images))
        .order_by(Product.is_featured.desc(), Product.created_at.desc(), Product.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    if filters:
        stmt = stmt.where(*filters)

    items = list(db.scalars(stmt).unique())
    pages = max(1, math.ceil(total / page_size))

    return ProductListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get("/{slug}", response_model=ProductOut)
def get_product_by_slug(slug: str, db: Session = Depends(get_db)):
    """Devuelve el detalle de un producto por su slug."""
    product = db.scalar(
        select(Product)
        .options(joinedload(Product.category), selectinload(Product.images))
        .where(Product.slug == slug)
    )
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Producto no encontrado",
        )
    return product


@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Crea un nuevo producto con sus imágenes en Cloudinary (solo admin)."""
    category = db.scalar(select(Category).where(Category.id == payload.category_id))
    if not category:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La categoría seleccionada no existe",
        )

    slug = _unique_product_slug(db, payload.slug or payload.name)
    product = Product(
        category_id=payload.category_id,
        name=payload.name.strip(),
        slug=slug,
        description=payload.description.strip() if payload.description else None,
        price_clp=payload.price_clp,
        material=payload.material.strip(),
        stock=payload.stock,
        is_available=payload.is_available,
        is_featured=payload.is_featured,
    )
    for idx, img in enumerate(payload.images):
        product.images.append(
            ProductImage(
                url=img.url,
                public_id=img.public_id,
                position=img.position if img.position > 0 else idx,
            )
        )

    db.add(product)
    db.commit()
    created = _load_product(db, product.id)
    trigger_catalog_revalidation(slug=product.slug)
    return created


@router.patch("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Actualiza un producto y sincroniza imágenes removidas en Cloudinary (solo admin)."""
    product = _load_product(db, product_id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Producto no encontrado",
        )

    if payload.category_id is not None:
        cat_exists = db.scalar(select(Category.id).where(Category.id == payload.category_id))
        if not cat_exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La categoría seleccionada no existe",
            )
        product.category_id = payload.category_id

    if payload.name is not None:
        product.name = payload.name.strip()
    if payload.slug is not None:
        product.slug = _unique_product_slug(db, payload.slug, exclude_id=product.id)
    if payload.description is not None:
        product.description = payload.description.strip() or None
    if payload.price_clp is not None:
        product.price_clp = payload.price_clp
    if payload.material is not None:
        product.material = payload.material.strip()
    if payload.stock is not None:
        product.stock = payload.stock
    if payload.is_available is not None:
        product.is_available = payload.is_available
    if payload.is_featured is not None:
        product.is_featured = payload.is_featured

    removed_public_ids: list[str] = []
    if payload.images is not None:
        new_public_ids = {img.public_id for img in payload.images}
        removed_public_ids = [
            old.public_id for old in product.images if old.public_id not in new_public_ids
        ]
        product.images.clear()
        db.flush()
        for idx, img in enumerate(payload.images):
            product.images.append(
                ProductImage(
                    url=img.url,
                    public_id=img.public_id,
                    position=img.position if img.position > 0 else idx,
                )
            )

    db.commit()
    if removed_public_ids:
        delete_cloudinary_assets(removed_public_ids)

    updated = _load_product(db, product.id)
    trigger_catalog_revalidation(slug=product.slug)
    return updated


@router.patch("/{product_id}/availability", response_model=ProductOut)
def toggle_product_availability(
    product_id: int,
    payload: ProductAvailabilityUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Switch rápido de Disponible / Agotado para el panel móvil (solo admin)."""
    product = _load_product(db, product_id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Producto no encontrado",
        )

    product.is_available = payload.is_available
    db.commit()
    updated = _load_product(db, product.id)
    trigger_catalog_revalidation(slug=product.slug)
    return updated


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Elimina un producto y limpia sus imágenes asociadas en Cloudinary (solo admin)."""
    product = _load_product(db, product_id)
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Producto no encontrado",
        )

    slug = product.slug
    public_ids = [img.public_id for img in product.images]

    db.delete(product)
    db.commit()

    delete_cloudinary_assets(public_ids)
    trigger_catalog_revalidation(slug=slug)
