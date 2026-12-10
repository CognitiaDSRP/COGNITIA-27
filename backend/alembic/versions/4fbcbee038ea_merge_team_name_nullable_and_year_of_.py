"""merge team_name_nullable and year_of_study

Revision ID: 4fbcbee038ea
Revises: e4b2a7c91f03, f3a2c1d9e7b4
Create Date: 2026-12-10 13:22:02.656128

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '4fbcbee038ea'
down_revision: Union[str, Sequence[str], None] = ('e4b2a7c91f03', 'f3a2c1d9e7b4')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
