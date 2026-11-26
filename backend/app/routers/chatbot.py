"""
app/routers/chatbot.py
-----------------------
Endpoints del chatbot.

Rutas:
  POST /api/chatbot          — Gemini AI con fallback NLP local
  POST /api/chatbot/mensaje  — NLP local explícito (sin Gemini)
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app.dependencies import get_chatbot

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/chatbot", tags=["Chatbot"])


# ---------------------------------------------------------------------------
# Schemas de request/response (simples, sin archivo de schema separado)
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    message: str
    history: list = []


class NLPRequest(BaseModel):
    mensaje: str


# ---------------------------------------------------------------------------
# POST /api/chatbot  — Gemini con fallback NLP
# ---------------------------------------------------------------------------

@router.post("")
async def handle_chatbot(
    request: Request,
    body: ChatRequest,
) -> dict:
    """
    Chatbot principal con Gemini AI.
    Si Gemini no está disponible o falla, cae al NLP local.
    """
    if not body.message:
        raise HTTPException(status_code=400, detail="No se recibió ningún mensaje.")

    chatbot_manager = get_chatbot(request)
    if not chatbot_manager:
        raise HTTPException(status_code=503, detail="Chatbot no disponible.")

    try:
        reply = await chatbot_manager.get_reply(body.message, body.history)
        return {"success": True, "reply": reply}
    except Exception as exc:
        logger.error("Error en chatbot: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Error procesando mensaje.") from exc


# ---------------------------------------------------------------------------
# POST /api/chatbot/mensaje  — NLP local explícito
# ---------------------------------------------------------------------------

@router.post("/mensaje")
async def procesar_mensaje_nlp(body: NLPRequest) -> dict:
    """
    Endpoint NLP local como alternativa directa (sin Gemini).
    Útil para pruebas o cuando se quiere evitar llamadas a la API de Google.
    """
    mensaje = body.mensaje.strip()
    if len(mensaje) < 2:
        raise HTTPException(status_code=400, detail="Mensaje vacío")

    try:
        import asyncio
        from app.utils.nlp_engine import nlp_engine  # type: ignore[import]
        respuesta = await asyncio.to_thread(nlp_engine.generar_respuesta, mensaje)
    except ImportError:
        respuesta = (
            "Hola, soy el asistente de la Dra. Sandra Torres. "
            "¿En qué puedo ayudarte?"
        )
    except Exception as exc:
        logger.error("Error en NLP endpoint: %s", exc)
        respuesta = "Lo siento, no pude procesar tu mensaje. Por favor intenta de nuevo."

    return {
        "mensaje_usuario": mensaje,
        "respuesta_chatbot": respuesta,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
