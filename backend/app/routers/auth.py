"""
app/routers/auth.py
--------------------
Endpoints de autenticación.

Rutas:
  POST /api/auth/login          — usuario + password
  POST /api/auth/google-login   — Google ID token
  POST /api/auth/admin-login    — alias legado (compatibilidad frontend actual)
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.dependencies import get_db
from app.schemas.auth import GoogleLoginRequest, LoginRequest, TokenResponse
from app.services.auth_service import AuthError, login_with_google, login_with_password

router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/login", response_model=TokenResponse)
async def login(
    body: LoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Autentica con usuario y contraseña. Requiere hCaptcha en producción."""
    try:
        return await login_with_password(
            db,
            usuario=body.usuario,
            password=body.password,
            captcha_token=body.captcha_token,
        )
    except AuthError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@router.post("/google-login", response_model=TokenResponse)
async def google_login(
    body: GoogleLoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Verifica un Google ID token y devuelve JWT."""
    try:
        return await login_with_google(db, credential=body.credential)
    except AuthError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@router.post("/admin-login", response_model=TokenResponse, include_in_schema=False)
async def admin_login_legacy(
    body: LoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Alias de compatibilidad — mismo servicio que /login sin CAPTCHA."""
    try:
        return await login_with_password(
            db,
            usuario=body.usuario,
            password=body.password,
            captcha_token=None,
        )
    except AuthError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
