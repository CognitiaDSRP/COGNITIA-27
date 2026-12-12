from uuid import UUID
from sqlalchemy import Integer, String, Uuid, CheckConstraint, text, Index
from sqlalchemy.orm import Mapped, mapped_column
from app.db.base import Base


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('user','admin')", name="check_user_role"),
        CheckConstraint("account_status IN ('active','inactive')", name="check_user_account_status"),
        CheckConstraint("year_of_study IS NULL OR year_of_study BETWEEN 1 AND 5", name="check_users_year_of_study"),
        Index("uq_users_email_lower", text("lower(email)"), unique=True),
    )

    # The SQL migration adds the FK to Supabase's externally managed auth.users table.
    user_id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True)
    uid: Mapped[str | None] = mapped_column(String(255), unique=True)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    last_name: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    phone: Mapped[str | None] = mapped_column(String(30))
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    university_id: Mapped[str | None] = mapped_column(String(100), unique=True)
    school_name: Mapped[str | None] = mapped_column(String(200))
    year_of_study: Mapped[int | None] = mapped_column(Integer)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="user", server_default=text("'user'"))
    account_status: Mapped[str] = mapped_column(String(20), nullable=False, default="active", server_default=text("'active'"))
