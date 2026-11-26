"""
app/routers/__init__.py
------------------------
Re-exporta todos los routers para registro centralizado en main.py.
"""

from app.routers.auth import router as auth_router
from app.routers.chatbot import router as chatbot_router
from app.routers.citas import calendar_router, router as citas_router
from app.routers.dashboard import (
    analisis_router,
    analytics_router,
    reportes_router,
    router as dashboard_router,
)
from app.routers.pacientes import router as pacientes_router
from app.routers.pacientes import submit_router
from app.routers.pagos import router as pagos_router

__all__ = [
    "auth_router",
    "pacientes_router",
    "submit_router",
    "citas_router",
    "calendar_router",
    "dashboard_router",
    "reportes_router",
    "analytics_router",
    "analisis_router",
    "pagos_router",
    "chatbot_router",
]
