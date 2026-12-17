"""Agrega reserved_stock a products para separar stock físico de stock reservado.

Revision ID: 0008_reserved_stock
Revises: 0007_orders_system
Create Date: 2026-12-17 15:05:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0008_reserved_stock"
down_revision: str | Sequence[str] | None = "0007_orders_system"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "products",
        sa.Column(
            "reserved_stock",
            sa.Integer(),
            server_default="0",
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("products", "reserved_stock")
