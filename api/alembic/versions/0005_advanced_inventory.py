"""Agrega inventario avanzado (availability_mode, lead_time_note, supplier_note) a products.

Revision ID: 0005_advanced_inventory
Revises: 0004_auth_customers_and_sessions
Create Date: 2026-12-17 13:00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005_advanced_inventory"
down_revision: str | Sequence[str] | None = "0004_auth_customers_and_sessions"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "products",
        sa.Column(
            "availability_mode",
            sa.String(length=24),
            server_default="in_stock",
            nullable=False,
        ),
    )
    op.add_column(
        "products",
        sa.Column("lead_time_note", sa.String(length=120), nullable=True),
    )
    op.add_column(
        "products",
        sa.Column("supplier_note", sa.Text(), nullable=True),
    )
    op.create_index(
        "ix_products_availability_mode",
        "products",
        ["availability_mode"],
        unique=False,
    )

    op.execute(
        """
        UPDATE products
        SET availability_mode = CASE
            WHEN is_available = true AND stock > 0 THEN 'in_stock'
            ELSE 'out_of_stock'
        END
        """
    )


def downgrade() -> None:
    op.drop_index("ix_products_availability_mode", table_name="products")
    op.drop_column("products", "supplier_note")
    op.drop_column("products", "lead_time_note")
    op.drop_column("products", "availability_mode")
