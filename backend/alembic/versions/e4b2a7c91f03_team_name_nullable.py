"""Teams start without a name: team.team_name becomes nullable.

A team is created (automatic id, the event, the registrant as leader, a join code) as soon as the
registration is submitted. The leader adds the name afterwards in Manage Team.

Revision ID: e4b2a7c91f03
Revises: e6d49ab821cf
"""
from alembic import op
import sqlalchemy as sa

revision = "e4b2a7c91f03"
down_revision = "e6d49ab821cf"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("team", "team_name", existing_type=sa.String(length=120), nullable=True)


def downgrade() -> None:
    # unnamed teams get their join code as a name so the NOT NULL constraint can come back
    op.execute("UPDATE team SET team_name = 'Team ' || join_code WHERE team_name IS NULL OR trim(team_name) = ''")
    op.alter_column("team", "team_name", existing_type=sa.String(length=120), nullable=False)
