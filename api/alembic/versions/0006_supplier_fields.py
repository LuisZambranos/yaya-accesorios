"""Agrega campos estructurados de proveedor (supplier_name, supplier_sku, supplier_url) a products.

Revision ID: 0006_supplier_fields
Revises: 0005_advanced_inventory
Create Date: 2026-12-17 13:40:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0006_supplier_fields"
down_revision: str | Sequence[str] | None = "0005_advanced_inventory"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("products", sa.Column("supplier_name", sa.String(length=120), nullable=True))
    op.add_column("products", sa.Column("supplier_sku", sa.String(length=80), nullable=True))
    op.add_column("products", sa.Column("supplier_url", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("products", "supplier_url")
    op.drop_column("products", "supplier_sku")
    op.drop_column("products", "supplier_name")
