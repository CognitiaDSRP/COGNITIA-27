from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings


engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    # Small pool per Cloud Run instance: 3 instances x 10 = 30 connections at most.
    pool_size=5,
    max_overflow=5,
    pool_recycle=300,
    # Supabase's transaction pooler does not support prepared statements; harmless in session mode.
    connect_args={"connect_timeout": 10, "prepare_threshold": None},
)


SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
