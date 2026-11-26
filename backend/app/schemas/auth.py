"""
app/schemas/auth.py
-------------------
Schemas Pydantic para autenticación y administradores.

Jerarquía:
    LoginRequest         ← credenciales usuario/password
    GoogleLoginRequest   ← token Google OAuth ID
    TokenResponse        ← JWT devuelto al cliente
    AdminResponse        ← datos del admin autenticado
    AdminCreate          ← creación de nuevo admin (uso interno)
    AdminUpdate          ← actualización parcial del admin
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------------------------------------------------------------------------
# Requests de login
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    """Credenciales para login con usuario/password."""
    usuario: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1)
    captcha_token: Optional[str] = Field(
        None, description="Token hCaptcha, requerido en producción"
    )


class GoogleLoginRequest(BaseModel):
    """ID token de Google OAuth 2.0 para login con Google."""
    credential: str = Field(..., description="Google ID token (JWT)")


# ---------------------------------------------------------------------------
# Respuesta de autenticación
# ---------------------------------------------------------------------------

class TokenResponse(BaseModel):
    """JWT devuelto al cliente tras autenticación exitosa."""
    access_token: str
    token_type: str = "bearer"
    usuario: str
    email: Optional[str] = None


# ---------------------------------------------------------------------------
# Admin — respuesta y operaciones CRUD
# ---------------------------------------------------------------------------

class AdminResponse(BaseModel):
    """Schema de salida para datos del administrador."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    usuario: str
    email: Optional[str] = None
    activo: bool
    fecha_creacion: datetime
    ultimo_login: Optional[datetime] = None


class AdminCreate(BaseModel):
    """Creación de nuevo administrador (uso interno / superadmin)."""
    usuario: str = Field(..., min_length=3, max_length=100)
    email: Optional[EmailStr] = None
    password: str = Field(..., min_length=8, description="Contraseña en texto plano, se hashea al guardar")
    activo: bool = True


class AdminUpdate(BaseModel):
    """PATCH parcial del admin — solo los campos a cambiar."""
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(None, min_length=8)
    activo: Optional[bool] = None
