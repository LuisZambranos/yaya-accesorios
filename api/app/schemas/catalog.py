"""Esquemas Pydantic v2 para categorías, productos e imágenes."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

AvailabilityMode = Literal["in_stock", "on_demand", "out_of_stock"]


class CategoryBase(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    slug: str | None = Field(default=None, min_length=2, max_length=120)
    display_order: int = Field(default=0, ge=0)


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    slug: str | None = Field(default=None, min_length=2, max_length=120)
    display_order: int | None = Field(default=None, ge=0)


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    display_order: int

    model_config = {"from_attributes": True}


class ProductImageIn(BaseModel):
    url: str = Field(min_length=10, max_length=500)
    public_id: str = Field(min_length=2, max_length=255)
    position: int = Field(default=0, ge=0)


class ProductImageOut(BaseModel):
    id: int
    url: str
    public_id: str
    position: int

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    category_id: int = Field(gt=0)
    sku: str = Field(min_length=2, max_length=64, description="Código único obligatorio")
    name: str = Field(min_length=2, max_length=160)
    slug: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    price_clp: int = Field(gt=0, description="Precio en CLP entero sin decimales")
    material: str = Field(min_length=2, max_length=100)
    measure_or_fit: str | None = Field(default=None, max_length=80)
    stock: int = Field(default=1, ge=0)
    availability_mode: AvailabilityMode = "in_stock"
    lead_time_note: str | None = Field(default=None, max_length=120)
    supplier_name: str | None = Field(default=None, max_length=120)
    supplier_sku: str | None = Field(default=None, max_length=80)
    supplier_url: str | None = Field(default=None, max_length=500)
    supplier_note: str | None = Field(default=None, max_length=1000)
    is_available: bool = True
    is_featured: bool = False
    needs_review: bool = False
    images: list[ProductImageIn] = Field(default_factory=list, max_length=10)


class ProductUpdate(BaseModel):
    category_id: int | None = Field(default=None, gt=0)
    sku: str | None = Field(default=None, min_length=2, max_length=64)
    name: str | None = Field(default=None, min_length=2, max_length=160)
    slug: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    price_clp: int | None = Field(default=None, gt=0)
    material: str | None = Field(default=None, min_length=2, max_length=100)
    measure_or_fit: str | None = Field(default=None, max_length=80)
    stock: int | None = Field(default=None, ge=0)
    availability_mode: AvailabilityMode | None = None
    lead_time_note: str | None = Field(default=None, max_length=120)
    supplier_name: str | None = Field(default=None, max_length=120)
    supplier_sku: str | None = Field(default=None, max_length=80)
    supplier_url: str | None = Field(default=None, max_length=500)
    supplier_note: str | None = Field(default=None, max_length=1000)
    is_available: bool | None = None
    is_featured: bool | None = None
    needs_review: bool | None = None
    images: list[ProductImageIn] | None = Field(default=None, max_length=10)


class ProductAvailabilityUpdate(BaseModel):
    is_available: bool


class ProductReviewUpdate(BaseModel):
    needs_review: bool


class ProductOut(BaseModel):
    id: int
    category_id: int
    category: CategoryOut | None = None
    sku: str
    name: str
    slug: str
    description: str | None
    price_clp: int
    material: str
    measure_or_fit: str | None = None
    stock: int
    reserved_stock: int = 0
    available_stock: int = 0
    availability_mode: AvailabilityMode = "in_stock"
    lead_time_note: str | None = None
    is_available: bool
    is_featured: bool
    needs_review: bool
    created_at: datetime
    updated_at: datetime
    images: list[ProductImageOut] = []

    model_config = {"from_attributes": True}


class ProductAdminOut(ProductOut):
    supplier_name: str | None = None
    supplier_sku: str | None = None
    supplier_url: str | None = None
    supplier_note: str | None = None


class ProductListResponse(BaseModel):
    items: list[ProductOut]
    total: int
    page: int
    page_size: int
    pages: int


class ProductAdminListResponse(BaseModel):
    items: list[ProductAdminOut]
    total: int
    page: int
    page_size: int
    pages: int
