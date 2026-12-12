"""Agrega tabla store_settings para configurar WhatsApp y correo desde /admin.

Revision ID: 0002_store_settings
Revises: 0001_initial_schema
Create Date: 2026-12-12 10:00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0002_store_settings"
down_revision: str | Sequence[str] | None = "0001_initial_schema"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "store_settings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "store_name",
            sa.String(length=120),
            server_default="Accesorios Yaya",
            nullable=False,
        ),
        sa.Column(
            "whatsapp_phone",
            sa.String(length=32),
            server_default="56912345678",
            nullable=False,
        ),
        sa.Column("contact_email", sa.String(length=255), nullable=True),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("store_settings")
