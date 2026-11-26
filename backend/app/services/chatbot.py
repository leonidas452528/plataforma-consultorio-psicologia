"""
app/services/chatbot.py
------------------------
ChatbotManager — interfaz con Gemini AI y fallback NLP local.

Cambios respecto a Flask:
  - get_reply() es ahora async (usa asyncio.to_thread para el SDK síncrono de Gemini)
  - La instancia se crea en el lifespan de main.py y se inyecta como dependencia
  - Fallback automático al NLP local si Gemini no está disponible o lanza error

Uso en routers:
    from app.services.chatbot import ChatbotManager
    chatbot = ChatbotManager()          # en lifespan
    reply = await chatbot.get_reply(msg, history)
"""

from __future__ import annotations

import asyncio
import logging

from app.core.config import settings

logger = logging.getLogger(__name__)

# Prompt del sistema (mismo que Flask)
_SYSTEM_INSTRUCTION = (
    "Eres un asistente virtual amigable y empático para la psicóloga Dra. Sandra Torres. "
    "Tu objetivo principal es conversar con el usuario para entender si necesita ayuda y guiarlo "
    "amablemente hacia la opción de agendar una cita. No debes proporcionar consejos médicos, "
    "diagnósticos ni terapia. Mantén tus respuestas breves y conversacionales."
)


class ChatbotManager:
    """
    Gestiona la conexión con Gemini AI y provee respuestas al chatbot.

    Atributos:
        _model: Modelo Gemini inicializado, o None si no está disponible.
    """

    def __init__(self) -> None:
        self._model = None
        self._init_gemini()

    def _init_gemini(self) -> None:
        api_key = settings.GEMINI_API_KEY
        if not api_key:
            logger.warning("GEMINI_API_KEY no encontrada. Chatbot Gemini deshabilitado.")
            return
        try:
            import google.generativeai as genai  # type: ignore[import]

            genai.configure(api_key=api_key)
            self._model = genai.GenerativeModel("gemini-flash-latest")
            logger.info("Conexión con Gemini AI exitosa.")
        except Exception as exc:
            logger.error("Error al inicializar Gemini: %s", exc, exc_info=True)

    def is_available(self) -> bool:
        """True si Gemini está inicializado y listo."""
        return self._model is not None

    # ------------------------------------------------------------------
    # Respuesta principal (async)
    # ------------------------------------------------------------------

    async def get_reply(self, user_message: str, history: list[dict]) -> str:
        """
        Genera una respuesta al mensaje del usuario.

        Intenta Gemini primero; cae al NLP local si Gemini no está disponible
        o si lanza una excepción.

        Args:
            user_message: Texto enviado por el usuario.
            history: Lista de mensajes anteriores en formato Gemini:
                     [{"role": "user"|"model", "parts": [{"text": "..."}]}]

        Returns:
            Texto de respuesta como string.
        """
        if not self.is_available():
            return await self._nlp_fallback(user_message)

        try:
            # El SDK de Gemini es síncrono → correr en threadpool
            reply = await asyncio.to_thread(
                self._gemini_reply_sync, user_message, history
            )
            return reply
        except Exception as exc:
            logger.error("Error con Gemini: %s", exc, exc_info=True)
            return await self._nlp_fallback(user_message)

    def _gemini_reply_sync(self, user_message: str, history: list[dict]) -> str:
        """Llama al SDK de Gemini de forma síncrona (para asyncio.to_thread)."""
        chat_session = self._model.start_chat(history=history)
        response = chat_session.send_message(
            f"{_SYSTEM_INSTRUCTION}\n\nUsuario: {user_message}"
            if not history
            else user_message
        )
        return response.text

    # ------------------------------------------------------------------
    # Fallback NLP local
    # ------------------------------------------------------------------

    async def _nlp_fallback(self, user_message: str) -> str:
        """Respuesta usando el NLP engine local (reglas/keywords)."""
        try:
            from app.utils.nlp_engine import nlp_engine  # type: ignore[import]

            return await asyncio.to_thread(nlp_engine.generar_respuesta, user_message)
        except ImportError:
            logger.warning("nlp_engine no disponible — respuesta genérica")
            return (
                "Hola, soy el asistente de la Dra. Sandra Torres. "
                "¿En qué puedo ayudarte hoy? Si deseas agendar una cita, "
                "puedes hacerlo directamente en nuestra página."
            )
        except Exception as exc:
            logger.error("Error en NLP fallback: %s", exc)
            return "Lo siento, no pude procesar tu mensaje. Por favor intenta de nuevo."
