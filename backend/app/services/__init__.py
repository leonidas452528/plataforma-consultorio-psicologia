"""
app/services/__init__.py
-------------------------
Re-exporta los servicios de negocio para importación centralizada.

Uso:
    from app.services import ChatbotManager, GoogleCalendarManager
    from app.services import verify_captcha, login_with_password
"""

from app.services.auth_service import (
    AuthError,
    get_admin_by_id,
    get_current_admin,
    login_with_google,
    login_with_password,
)
from app.services.captcha import verify_captcha
from app.services.chatbot import ChatbotManager
from app.services.epayco import (
    crear_checkout_payload,
    expirar_citas_pendientes,
    procesar_confirmacion,
    verify_payment_rest,
    verify_webhook_signature,
)
from app.services.google_calendar import GoogleCalendarManager

__all__ = [
    # auth
    "AuthError",
    "login_with_password",
    "login_with_google",
    "get_admin_by_id",
    "get_current_admin",
    # captcha
    "verify_captcha",
    # chatbot
    "ChatbotManager",
    # epayco
    "crear_checkout_payload",
    "verify_webhook_signature",
    "verify_payment_rest",
    "procesar_confirmacion",
    "expirar_citas_pendientes",
    # google calendar
    "GoogleCalendarManager",
]
