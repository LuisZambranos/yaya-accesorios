"""CRUD de categorías del catálogo."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.revalidate import trigger_catalog_revalidation
from app.core.security import require_admin
from app.core.utils import slugify
from app.models.category import Category
from app.models.product import Product
from app.models.user import User
from app.schemas.catalog import CategoryCreate, CategoryOut, CategoryUpdate

router = APIRouter(prefix="/v1/categories", tags=["categories"])


@router.get("", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    """Lista todas las categorías ordenadas por display_order."""
    return list(
        db.scalars(select(Category).order_by(Category.display_order, Category.id))
    )


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Crea una nueva categoría (solo admin)."""
    slug = slugify(payload.slug or payload.name)
    exists = db.scalar(select(Category).where(Category.slug == slug))
    if exists:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Ya existe una categoría con el slug '{slug}'",
        )

    category = Category(
        name=payload.name.strip(),
        slug=slug,
        display_order=payload.display_order,
    )
    db.add(category)
    db.commit()
    db.refresh(category)
    trigger_catalog_revalidation()
    return category


@router.patch("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Actualiza una categoría existente (solo admin)."""
    category = db.scalar(select(Category).where(Category.id == category_id))
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Categoría no encontrada",
        )

    if payload.name is not None:
        category.name = payload.name.strip()
    if payload.slug is not None:
        new_slug = slugify(payload.slug)
        conflict = db.scalar(
            select(Category).where(Category.slug == new_slug, Category.id != category_id)
        )
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Ya existe una categoría con el slug '{new_slug}'",
            )
        category.slug = new_slug
    if payload.display_order is not None:
        category.display_order = payload.display_order

    db.commit()
    db.refresh(category)
    trigger_catalog_revalidation()
    return category


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    """Elimina una categoría si no tiene productos asociados (solo admin)."""
    category = db.scalar(select(Category).where(Category.id == category_id))
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Categoría no encontrada",
        )

    product_count = db.scalar(
        select(func.count()).select_from(Product).where(Product.category_id == category_id)
    )
    if product_count and product_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No puedes eliminar una categoría que aún tiene productos",
        )

    db.delete(category)
    db.commit()
    trigger_catalog_revalidation()
