"""
app/db/session.py
-----------------
Motor SQLAlchemy, fábrica de sesiones y dependencia get_db para FastAPI.

Diseño:
  - Motor síncrono (pymysql) — misma compatibilidad que el Flask actual.
  - Pool de conexiones configurado para producción.
  - get_db() sigue el patrón recomendado por FastAPI: yield + finally.

Migración a async (opcional en el futuro):
  Reemplazar create_engine → create_async_engine
  y sessionmaker → async_sessionmaker con AsyncSession.
  Requiere cambiar driver a: mysql+aiomysql://...
"""

from __future__ import annotations

import logging
from typing import Generator

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

logger = logging.getLogger("doctora.db")

# ---------------------------------------------------------------------------
# Motor de base de datos
# ---------------------------------------------------------------------------
engine = create_engine(
    settings.database_url,
    # Pool de conexiones
    pool_size=10,           # conexiones permanentes en el pool
    max_overflow=20,        # conexiones extra bajo alta carga
    pool_timeout=30,        # segundos de espera para obtener conexión
    pool_recycle=1800,      # reciclar conexiones cada 30 min (evita MySQL 8h timeout)
    pool_pre_ping=True,     # verifica conexión antes de usarla (detecta desconexiones)
    # Eco de SQL: solo en desarrollo para no saturar logs en producción
    echo=settings.DEBUG and not settings.is_production,
    # Charset
    connect_args={"charset": "utf8mb4"} if settings.database_url.startswith("mysql") else {},
)


@event.listens_for(engine, "connect")
def set_session_options(dbapi_connection, connection_record):
    """
    Configura opciones a nivel de conexión MySQL.
    Se ejecuta cada vez que se abre una conexión nueva.
    """
    if engine.dialect.name != "mysql":
        return
    with dbapi_connection.cursor() as cursor:
        cursor.execute("SET SESSION time_zone = '+00:00'")   # UTC siempre
        cursor.execute("SET NAMES utf8mb4")


# ---------------------------------------------------------------------------
# Fábrica de sesiones
# ---------------------------------------------------------------------------
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,   # transacciones manuales (commit/rollback explícito)
    autoflush=False,    # no hacer flush automático antes de queries
    expire_on_commit=False,  # los objetos no expiran tras commit (útil en FastAPI)
)


# ---------------------------------------------------------------------------
# Dependencia FastAPI — get_db
# ---------------------------------------------------------------------------
def get_db() -> Generator[Session, None, None]:
    """
    Dependencia de inyección de FastAPI para obtener una sesión de BD.

    Garantiza que la sesión se cierra aunque el endpoint lance una excepción.

    Uso en rutas:

        @router.get("/pacientes")
        def listar(db: Session = Depends(get_db)):
            return db.query(Paciente).all()
    """
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


# ---------------------------------------------------------------------------
# Verificación de conectividad (llamada en el lifespan de main.py)
# ---------------------------------------------------------------------------
def check_db_connection() -> bool:
    """
    Verifica que la base de datos sea accesible.
    Retorna True si la conexión es exitosa, False si falla.
    """
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info(f"BD conectada: {settings.DB_HOST}/{settings.DB_NAME}")
        return True
    except Exception as exc:
        logger.error(f"Error conectando a la BD: {exc}")
        return False
