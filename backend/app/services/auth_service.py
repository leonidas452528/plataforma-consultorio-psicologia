"""
app/services/auth_service.py
-----------------------------
Lógica de negocio para autenticación de administradores.

Responsabilidades:
  - Login usuario/password (con CAPTCHA)
  - Login con Google OAuth ID token
  - Creación de JWT
  - Actualización de ultimo_login

El servicio no maneja HTTP ni FastAPI; los routers llaman estas funciones
y convierten las excepciones en respuestas HTTP.
"""

from __future__ import annotations

import logging
import os
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    get_subject_from_token,
    verify_password,
)
from app.models.admin import AdminUsuario
from app.schemas.auth import TokenResponse
from app.services.captcha import verify_captcha

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Excepciones de dominio (el router las convierte en HTTP)
# ---------------------------------------------------------------------------

class AuthError(Exception):
    """Error de autenticación con código HTTP sugerido."""
    def __init__(self, message: str, status_code: int = 401):
        super().__init__(message)
        self.status_code = status_code


# ---------------------------------------------------------------------------
# Login usuario / password
# ---------------------------------------------------------------------------

async def login_with_password(
    db: Session,
    usuario: str,
    password: str,
    captcha_token: str | None = None,
) -> TokenResponse:
    """
    Autentica un admin con usuario + contraseña.

    Raises:
        AuthError: Si CAPTCHA falla, credenciales inválidas, o usuario inactivo.
    """
    # Verificar CAPTCHA
    captcha_ok = await verify_captcha(captcha_token)
    if not captcha_ok:
        raise AuthError("Verificación CAPTCHA fallida", status_code=400)

    # Buscar admin
    admin: AdminUsuario | None = (
        db.query(AdminUsuario).filter_by(usuario=usuario).first()
    )

    if not admin or not verify_password(password, admin.password_hash):
        logger.warning("Login fallido para usuario: %s", usuario)
        raise AuthError("Credenciales inválidas")

    if not admin.activo:
        raise AuthError("Usuario inactivo", status_code=403)

    # Actualizar ultimo_login
    admin.ultimo_login = datetime.now(timezone.utc).replace(tzinfo=None)
    db.commit()

    access_token = create_access_token(subject=str(admin.id))
    logger.info("Login exitoso: %s", usuario)

    return TokenResponse(
        access_token=access_token,
        usuario=admin.usuario,
        email=admin.email,
    )


# ---------------------------------------------------------------------------
# Login con Google OAuth
# ---------------------------------------------------------------------------

async def login_with_google(
    db: Session,
    credential: str,
) -> TokenResponse:
    """
    Verifica un Google ID token y devuelve JWT.

    Busca o crea un AdminUsuario asociado al email de Google.

    Raises:
        AuthError: Si el token es inválido o GOOGLE_CLIENT_ID no está configurado.
    """
    from google.auth.transport.requests import Request
    from google.oauth2 import id_token as google_id_token
    from app.core.config import settings

    client_id = settings.GOOGLE_CLIENT_ID
    if not client_id:
        raise AuthError("GOOGLE_CLIENT_ID no configurado en el servidor", status_code=500)

    try:
        id_info = google_id_token.verify_oauth2_token(
            credential, Request(), client_id
        )
    except ValueError as exc:
        logger.warning("Google token inválido: %s", exc)
        raise AuthError("Token de Google inválido") from exc

    email: str = id_info.get("email", "")
    name: str = id_info.get("name", email)

    # Buscar o crear admin para este email
    admin: AdminUsuario | None = db.query(AdminUsuario).filter_by(email=email).first()
    if not admin:
        admin = AdminUsuario(
            usuario=email,
            email=email,
            activo=True,
        )
        # Contraseña aleatoria — el login es exclusivamente por Google
        import secrets
        admin.set_password(secrets.token_hex(32))
        db.add(admin)

    admin.ultimo_login = datetime.now(timezone.utc).replace(tzinfo=None)
    db.commit()

    access_token = create_access_token(subject=str(admin.id))
    logger.info("Google login exitoso: %s", email)

    return TokenResponse(
        access_token=access_token,
        usuario=name,
        email=email,
    )


# ---------------------------------------------------------------------------
# Helpers para routers / dependencies
# ---------------------------------------------------------------------------

def get_admin_by_id(db: Session, admin_id: int) -> AdminUsuario | None:
    """Busca un admin por PK. Retorna None si no existe."""
    return db.get(AdminUsuario, admin_id)


def get_current_admin(db: Session, token: str) -> AdminUsuario:
    """
    Decodifica el JWT y devuelve el admin activo correspondiente.

    Raises:
        AuthError: Si el token es inválido, el admin no existe o está inactivo.
    """
    subject = get_subject_from_token(token)
    if not subject:
        raise AuthError("Token inválido o expirado")

    try:
        admin_id = int(subject)
    except ValueError:
        raise AuthError("Token inválido")

    admin = get_admin_by_id(db, admin_id)
    if not admin:
        raise AuthError("Usuario no encontrado")
    if not admin.activo:
        raise AuthError("Usuario inactivo", status_code=403)

    return admin
