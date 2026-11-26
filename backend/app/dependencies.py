"""
app/dependencies.py
--------------------
Dependencias reutilizables para inyección con FastAPI Depends().

Contenido:
  - get_db()           → sesión SQLAlchemy (generador)
  - get_current_admin  → AdminUsuario autenticado vía Bearer JWT
  - ServiceContainer   → singletons de servicios (Calendar, Chatbot)
  - get_calendar / get_chatbot → inyectores de servicios del lifespan
"""

from __future__ import annotations

from typing import Generator

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models.admin import AdminUsuario
from app.services.auth_service import AuthError, get_current_admin as _get_current_admin

# ---------------------------------------------------------------------------
# DB session
# ---------------------------------------------------------------------------

def get_db() -> Generator[Session, None, None]:
    """Generador de sesión SQLAlchemy — cierra tras cada request."""
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


# ---------------------------------------------------------------------------
# JWT — Bearer token
# ---------------------------------------------------------------------------

_bearer = HTTPBearer(auto_error=True)


async def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(_bearer),
    db: Session = Depends(get_db),
) -> AdminUsuario:
    """
    Dependency que extrae el JWT del header Authorization: Bearer <token>
    y retorna el AdminUsuario activo correspondiente.

    Lanza HTTP 401/403 si el token es inválido o el admin está inactivo.
    """
    try:
        return _get_current_admin(db, credentials.credentials)
    except AuthError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


# ---------------------------------------------------------------------------
# Servicios del lifespan (inyectados via request.app.state)
# ---------------------------------------------------------------------------

def get_calendar(request: Request):
    """Retorna la instancia de GoogleCalendarManager del lifespan.
    Si el estado no tiene una instancia válida, intenta crear una nueva."""
    manager = getattr(request.app.state, "calendar_manager", None)
    if manager is None or not manager.is_available():
        try:
            from app.services.google_calendar import GoogleCalendarManager
            manager = GoogleCalendarManager()
            if manager.is_available():
                request.app.state.calendar_manager = manager
            else:
                manager = None
        except Exception:
            manager = None
    return manager


def get_chatbot(request: Request):
    """Retorna la instancia de ChatbotManager del lifespan."""
    return getattr(request.app.state, "chatbot_manager", None)
