"""
app/core/security.py
--------------------
Utilidades JWT y hashing de contraseñas.

Regla de compatibilidad: werkzeug.security se mantiene para que los hashes
existentes en MySQL (pbkdf2:sha256) sigan funcionando sin migración.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional

from jose import JWTError, jwt
from werkzeug.security import check_password_hash, generate_password_hash

from app.core.config import settings


# ---------------------------------------------------------------------------
# Contraseñas — werkzeug (compatible con hashes pbkdf2:sha256 existentes)
# ---------------------------------------------------------------------------

def hash_password(plain: str) -> str:
    """Genera hash pbkdf2:sha256 compatible con la BD actual."""
    if not plain or len(plain) < 6:
        raise ValueError("La contraseña debe tener al menos 6 caracteres")
    return generate_password_hash(plain, method="pbkdf2:sha256")


def verify_password(plain: str, hashed: str) -> bool:
    """Verifica contraseña contra hash werkzeug almacenado en MySQL."""
    return check_password_hash(hashed, plain)


# ---------------------------------------------------------------------------
# JWT — python-jose
# ---------------------------------------------------------------------------

def create_access_token(subject: str, expires_delta: Optional[timedelta] = None) -> str:
    """
    Crea un JWT de acceso.

    Args:
        subject: Identificador del usuario (admin.id como str).
        expires_delta: Tiempo de vida. Por defecto usa JWT_ACCESS_TOKEN_EXPIRE_MINUTES.

    Returns:
        Token JWT firmado.
    """
    expire = datetime.now(timezone.utc) + (
        expires_delta
        or timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload = {"sub": subject, "exp": expire, "iat": datetime.now(timezone.utc)}
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(subject: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {"sub": subject, "exp": expire, "type": "refresh"}
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str) -> dict:
    """
    Decodifica y valida un JWT.

    Raises:
        JWTError: Si el token es inválido o expiró.
    """
    return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])


def get_subject_from_token(token: str) -> Optional[str]:
    """Devuelve el 'sub' del token o None si es inválido."""
    try:
        payload = decode_token(token)
        return payload.get("sub")
    except JWTError:
        return None
