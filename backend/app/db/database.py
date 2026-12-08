from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from app.core.config import settings


connect_args = {"connect_timeout": 10}

# Supabase transaction pooler (port 6543) does not support prepared statements,
# so turn them off for psycopg when the URL points at it.
if make_url(settings.DATABASE_URL).port == 6543:
    connect_args["prepare_threshold"] = None

engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    # Small pool per Cloud Run instance: 3 instances x 10 = 30 connections at most.
    pool_size=5,
    max_overflow=5,
    pool_recycle=300,
    connect_args=connect_args,
)


SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False
)


def get_db():

    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()
