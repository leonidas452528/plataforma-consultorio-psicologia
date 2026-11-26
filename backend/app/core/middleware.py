"""
app/core/middleware.py
----------------------
Middleware de seguridad y monitoreo de rendimiento.
Se registra en main.py via app.add_middleware() o @app.middleware("http").
"""

from __future__ import annotations

import time
import logging

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.core.config import settings

logger = logging.getLogger("doctora.middleware")


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Agrega headers de seguridad a todas las respuestas.
    Equivalente al after_request de Flask.
    """

    async def dispatch(self, request: Request, call_next) -> Response:
        t0 = time.perf_counter()
        response: Response = await call_next(request)
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)

        # Performance monitoring
        response.headers["X-Response-Time"] = f"{elapsed_ms}ms"
        if elapsed_ms > 1000:
            logger.warning(f"Respuesta lenta: {request.url.path} — {elapsed_ms}ms")

        # Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["Cross-Origin-Opener-Policy"] = "unsafe-none"  # requerido para Google OAuth
        response.headers["X-Permitted-Cross-Domain-Policies"] = "none"

        # HSTS solo en producción (HTTPS)
        if settings.is_production:
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains; preload"
            )

        # Content-Security-Policy
        csp_parts = [
            "default-src 'self'",
            (
                "script-src 'self' 'unsafe-inline' "
                "https://accounts.google.com "
                "https://js.hcaptcha.com "
                "https://checkout.epayco.co "
                "https://apis.google.com"
            ),
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: https:",
            (
                "connect-src 'self' "
                "https://accounts.google.com "
                "https://www.googleapis.com "
                "https://gmail.googleapis.com "
                "https://api.hcaptcha.com "
                "https://secure.epayco.co"
            ),
            "frame-src https://hcaptcha.com https://*.hcaptcha.com https://accounts.google.com",
            "object-src 'none'",
        ]
        response.headers["Content-Security-Policy"] = "; ".join(csp_parts)

        return response
