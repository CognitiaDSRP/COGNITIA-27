"""Add year of study to user profiles.

Revision ID: f3a2c1d9e7b4
Revises: e6d49ab821cf
"""
from alembic import op
import sqlalchemy as sa


revision = "f3a2c1d9e7b4"
down_revision = "e6d49ab821cf"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("year_of_study", sa.Integer(), nullable=True))
    op.create_check_constraint(
        "check_users_year_of_study",
        "users",
        "year_of_study IS NULL OR year_of_study BETWEEN 1 AND 5",
    )


def downgrade() -> None:
    op.drop_constraint("check_users_year_of_study", "users", type_="check")
    op.drop_column("users", "year_of_study")
