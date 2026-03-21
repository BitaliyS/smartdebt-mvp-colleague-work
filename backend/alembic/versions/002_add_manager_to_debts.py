"""Add manager_id to debts

Revision ID: 002
Revises: 001
Create Date: 2026-03-20

"""
from alembic import op
import sqlalchemy as sa

revision: str = "002"
down_revision: str = "001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("debts", sa.Column("manager_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_debts_manager_id",
        "debts", "users",
        ["manager_id"], ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint("fk_debts_manager_id", "debts", type_="foreignkey")
    op.drop_column("debts", "manager_id")