"""
app/db/base.py
--------------
DeclarativeBase compartida por todos los modelos.
Se importa aquí para que Alembic (migraciones) pueda descubrir todos los modelos.
"""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Base para todos los modelos ORM del proyecto."""
    pass
