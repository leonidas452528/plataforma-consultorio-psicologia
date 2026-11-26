"""
app/services/captcha.py
-----------------------
Verificación hCaptcha.

El servicio es stateless — solo expone verify_captcha().
En desarrollo (HCAPTCHA_ENABLED=false) siempre retorna True.
"""

from __future__ import annotations

import logging

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

HCAPTCHA_VERIFY_URL = "https://api.hcaptcha.com/siteverify"


async def verify_captcha(token: str | None) -> bool:
    """
    Verifica un token hCaptcha contra la API oficial.

    Args:
        token: Token recibido del frontend ('h-captcha-response').

    Returns:
        True si el token es válido (o si hCaptcha está deshabilitado).
        False si el token es inválido o la verificación falla.
    """
    if not settings.HCAPTCHA_ENABLED:
        return True  # bypass en desarrollo

    if not token:
        return False

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(
                HCAPTCHA_VERIFY_URL,
                data={
                    "secret": settings.HCAPTCHA_SECRET,
                    "response": token,
                },
            )
            result = resp.json()
            success = result.get("success", False)
            if not success:
                logger.warning(
                    "hCaptcha rechazó token. Error-codes: %s",
                    result.get("error-codes", []),
                )
            return success
    except Exception as exc:
        logger.error("Error verificando hCaptcha: %s", exc)
        return False
