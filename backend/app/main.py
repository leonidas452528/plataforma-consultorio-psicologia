"""
app/main.py
-----------
Punto de entrada de la aplicación FastAPI.

Ejecutar en desarrollo:
    uvicorn app.main:app --reload --port 5000

Ejecutar en producción (Gunicorn + Uvicorn workers):
    gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:5000
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.core.config import settings
from app.core.middleware import SecurityHeadersMiddleware
from app.db.session import check_db_connection

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s — %(name)s — %(levelname)s — %(message)s",
)
logger = logging.getLogger("doctora.main")

# Suprimir logs ruidosos de librerías externas y peticiones automáticas del navegador
logging.getLogger("googleapiclient.discovery_cache").setLevel(logging.WARNING)
logging.getLogger("googleapiclient.discovery").setLevel(logging.WARNING)
logging.getLogger("google.auth.transport").setLevel(logging.WARNING)

class _NoiseFilter(logging.Filter):
    """Filtra peticiones automáticas del navegador que no son relevantes."""
    _SKIP = ("/favicon.ico", "/.well-known/")
    def filter(self, record: logging.LogRecord) -> bool:
        msg = record.getMessage()
        return not any(s in msg for s in self._SKIP)

logging.getLogger("uvicorn.access").addFilter(_NoiseFilter())


# ---------------------------------------------------------------------------
# Lifespan: servicios singleton (Calendar, Chatbot)
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Inicializa servicios al arrancar y los limpia al apagar.
    Los servicios se exponen en app.state para inyección vía request.app.state.
    """
    logger.info(
        "Doctora API iniciando | entorno=%s | debug=%s | BD=%s/%s",
        settings.APP_ENV, settings.DEBUG, settings.DB_HOST, settings.DB_NAME,
    )

    # Verificar conexión a BD
    check_db_connection()

    # Google Calendar
    from app.services.google_calendar import GoogleCalendarManager
    try:
        cal = GoogleCalendarManager()
        app.state.calendar_manager = cal
        if cal.is_available():
            logger.info("Google Calendar Manager inicializado.")
        else:
            logger.warning("Google Calendar no disponible (credentials.json ausente o inválido).")
    except Exception as exc:
        app.state.calendar_manager = None
        logger.error("Fallo al inicializar Google Calendar: %s", exc)

    # Chatbot (Gemini)
    from app.services.chatbot import ChatbotManager
    try:
        chatbot = ChatbotManager()
        app.state.chatbot_manager = chatbot
        if chatbot.is_available():
            logger.info("Chatbot Gemini inicializado.")
        else:
            logger.info("Chatbot en modo NLP local (GEMINI_API_KEY no configurada).")
    except Exception as exc:
        app.state.chatbot_manager = None
        logger.error("Fallo al inicializar Chatbot: %s", exc)

    yield

    logger.info("Doctora API cerrando.")


# ---------------------------------------------------------------------------
# Rate limiter global (slowapi)
# ---------------------------------------------------------------------------
limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])


# ---------------------------------------------------------------------------
# Aplicación FastAPI
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Doctora API",
    description=(
        "API REST para el consultorio de la Dra. Sandra Torres. "
        "Gestión de pacientes, citas, pagos y analítica."
    ),
    version="2.0.0",
    docs_url="/docs" if not settings.is_production else None,
    redoc_url="/redoc" if not settings.is_production else None,
    lifespan=lifespan,
)

# Limiter en state para que slowapi funcione con los decoradores de los routers
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ---------------------------------------------------------------------------
# Middlewares
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
    expose_headers=["X-Response-Time"],
)
app.add_middleware(SecurityHeadersMiddleware)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
from app.routers import (   # noqa: E402  (importación tras middleware para evitar ciclos)
    analisis_router,
    analytics_router,
    auth_router,
    calendar_router,
    chatbot_router,
    citas_router,
    dashboard_router,
    pacientes_router,
    pagos_router,
    reportes_router,
    submit_router,
)

app.include_router(auth_router)
app.include_router(pacientes_router)
app.include_router(submit_router)
app.include_router(citas_router)
app.include_router(calendar_router)
app.include_router(dashboard_router)
app.include_router(reportes_router)
app.include_router(analytics_router)
app.include_router(analisis_router)
app.include_router(pagos_router)
app.include_router(chatbot_router)


# ---------------------------------------------------------------------------
# Health checks
# ---------------------------------------------------------------------------
@app.get("/", tags=["Health"])
async def root() -> dict:
    return {
        "status": "ok",
        "service": "Doctora API",
        "version": "2.0.0",
        "environment": settings.APP_ENV,
        "docs": "/docs" if not settings.is_production else "disabled",
    }


@app.get("/api/health", tags=["Health"])
async def health() -> dict:
    return {"status": "healthy"}
