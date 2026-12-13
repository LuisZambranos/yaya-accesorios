"""Agrega sku obligatorio, measure_or_fit y needs_review a products.

Revision ID: 0003_product_sku_measure_review
Revises: 0002_store_settings
Create Date: 2026-12-13 17:10:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003_product_sku_measure_review"
down_revision: str | Sequence[str] | None = "0002_store_settings"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("products", sa.Column("sku", sa.String(length=64), nullable=True))
    op.add_column("products", sa.Column("measure_or_fit", sa.String(length=80), nullable=True))
    op.add_column(
        "products",
        sa.Column(
            "needs_review",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )

    # Rellena SKUs para cualquier producto previo de prueba antes de exigir NOT NULL
    op.execute("UPDATE products SET sku = 'SKU-' || id WHERE sku IS NULL OR sku = ''")

    op.alter_column("products", "sku", existing_type=sa.String(length=64), nullable=False)
    op.create_index("ix_products_sku", "products", ["sku"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_products_sku", table_name="products")
    op.drop_column("products", "needs_review")
    op.drop_column("products", "measure_or_fit")
    op.drop_column("products", "sku")
