"""
app/services/google_calendar.py
--------------------------------
GoogleCalendarManager — interfaz con la API de Google Calendar.

Cambios respecto a Flask:
  - create_event() y get_availability() son ahora async (asyncio.to_thread)
  - Rutas de credentials/token leídas desde settings (BASE_DIR)
  - La instancia se crea en el lifespan de main.py y se inyecta como dependencia

Uso en routers:
    from app.services.google_calendar import GoogleCalendarManager
    cal = GoogleCalendarManager()               # en lifespan
    slots = await cal.get_availability("2026-04-10")
    event = await cal.create_event(...)
"""

from __future__ import annotations

import asyncio
import logging
import os
from datetime import datetime, timedelta
from typing import Any

import pytz

from app.core.config import settings

logger = logging.getLogger(__name__)

SCOPES = ["https://www.googleapis.com/auth/calendar"]
TIMEZONE = "America/Bogota"
WORK_START_HOUR = 8
WORK_END_HOUR = 17
APPOINTMENT_DURATION_MINS = 60
BUFFER_MINS = 15


class GoogleCalendarManager:
    """
    Gestiona autenticación y operaciones de Google Calendar.

    El servicio es síncrono internamente (SDK de Google); los métodos públicos
    son async y delegan a asyncio.to_thread para no bloquear el event loop.
    """

    def __init__(self) -> None:
        self.service = self._authenticate()

    # ------------------------------------------------------------------
    # Autenticación
    # ------------------------------------------------------------------

    def _authenticate(self) -> Any | None:
        """
        Autentica con credenciales OAuth2.
        Usa token.json si existe; si expiró lo renueva; si no existe,
        lanza InstalledAppFlow (solo válido en entorno local con browser).
        """
        try:
            from google.auth.transport.requests import Request
            from google.oauth2.credentials import Credentials
            from google_auth_oauthlib.flow import InstalledAppFlow
            from googleapiclient.discovery import build
        except ImportError as exc:
            logger.error("Dependencias de Google no instaladas: %s", exc)
            return None

        base_dir = os.path.dirname(os.path.abspath(__file__))
        # Subir hasta backend/ desde app/services/
        backend_dir = os.path.dirname(os.path.dirname(base_dir))
        credentials_file = os.path.join(backend_dir, "credentials.json")
        token_file = os.path.join(backend_dir, "token.json")

        creds = None
        if os.path.exists(token_file):
            creds = Credentials.from_authorized_user_file(token_file, SCOPES)

        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                try:
                    creds.refresh(Request())
                except Exception as exc:
                    logger.error("Error refrescando token Google: %s", exc)
                    creds = None

            if not creds:
                if not os.path.exists(credentials_file):
                    logger.error(
                        "credentials.json no encontrado en %s", credentials_file
                    )
                    return None
                try:
                    flow = InstalledAppFlow.from_client_secrets_file(
                        credentials_file, SCOPES
                    )
                    creds = flow.run_local_server(port=0)
                except Exception as exc:
                    logger.error("Error en OAuth flow: %s", exc)
                    return None

            with open(token_file, "w") as f:
                f.write(creds.to_json())

        try:
            return build("calendar", "v3", credentials=creds)
        except Exception as exc:
            logger.error("Error construyendo servicio Calendar: %s", exc)
            return None

    def is_available(self) -> bool:
        """True si el servicio de Calendar está inicializado."""
        return self.service is not None

    # ------------------------------------------------------------------
    # Crear evento (async)
    # ------------------------------------------------------------------

    async def create_event(
        self,
        summary: str,
        start_time: str,
        end_time: str,
        timezone: str = TIMEZONE,
        attendees: list[str] | None = None,
        description: str | None = None,
        calendar_id: str | None = None,
    ) -> dict[str, Any] | None:
        """
        Crea un evento en Google Calendar.

        Args:
            summary: Título del evento.
            start_time: ISO 8601, ej. "2026-04-10T09:00:00".
            end_time: ISO 8601, ej. "2026-04-10T10:00:00".
            timezone: Zona horaria del evento.
            attendees: Lista de emails a invitar.
            description: Descripción/notas del evento.
            calendar_id: ID del calendario destino (usa settings.GOOGLE_CALENDAR_ID si None).

        Returns:
            Dict con el evento creado (incluye 'id'), o None si falla.
        """
        if not self.is_available():
            logger.warning("Google Calendar no disponible — evento no creado")
            return None
        return await asyncio.to_thread(
            self._create_event_sync,
            summary, start_time, end_time, timezone, attendees, description, calendar_id,
        )

    def _create_event_sync(
        self,
        summary: str,
        start_time: str,
        end_time: str,
        timezone: str,
        attendees: list[str] | None,
        description: str | None,
        calendar_id: str | None,
    ) -> dict[str, Any] | None:
        from googleapiclient.errors import HttpError

        cal_id = calendar_id or settings.GOOGLE_CALENDAR_ID
        event_body = {
            "summary": summary,
            "description": description or "",
            "start": {"dateTime": start_time, "timeZone": timezone},
            "end": {"dateTime": end_time, "timeZone": timezone},
            "attendees": [{"email": e} for e in (attendees or [])],
            "reminders": {
                "useDefault": False,
                "overrides": [
                    {"method": "email", "minutes": 24 * 60},
                    {"method": "popup", "minutes": 10},
                ],
            },
        }
        try:
            created = (
                self.service.events()
                .insert(calendarId=cal_id, body=event_body, sendUpdates="all")
                .execute()
            )
            logger.info("Evento creado en Calendar: %s", created.get("id"))
            return created
        except HttpError as exc:
            logger.error("Error creando evento Calendar: %s", exc)
            raise

    # ------------------------------------------------------------------
    # Disponibilidad (async)
    # ------------------------------------------------------------------

    async def get_availability(
        self,
        date_str: str,
        calendar_id: str | None = None,
    ) -> list[str]:
        """
        Devuelve los horarios disponibles para una fecha dada.

        Args:
            date_str: Fecha en formato 'YYYY-MM-DD'.
            calendar_id: ID del calendario (usa settings.GOOGLE_CALENDAR_ID si None).

        Returns:
            Lista de strings HH:MM de slots disponibles.
        """
        if not self.is_available():
            raise RuntimeError("Servicio de Google Calendar no disponible")
        return await asyncio.to_thread(self._get_availability_sync, date_str, calendar_id)

    def _get_availability_sync(
        self,
        date_str: str,
        calendar_id: str | None,
    ) -> list[str]:
        tz = pytz.timezone(TIMEZONE)
        day = datetime.strptime(date_str, "%Y-%m-%d")
        start_local = tz.localize(
            day.replace(hour=WORK_START_HOUR, minute=0, second=0, microsecond=0)
        )
        end_local = tz.localize(
            day.replace(hour=WORK_END_HOUR, minute=0, second=0, microsecond=0)
        )

        cal_id = calendar_id or settings.GOOGLE_CALENDAR_ID
        events_result = (
            self.service.events()
            .list(
                calendarId=cal_id,
                timeMin=start_local.isoformat(),
                timeMax=end_local.isoformat(),
                singleEvents=True,
                orderBy="startTime",
            )
            .execute()
        )
        busy_slots = events_result.get("items", [])

        available: list[str] = []
        current = start_local
        last_start = end_local - timedelta(minutes=APPOINTMENT_DURATION_MINS)

        while current <= last_start:
            slot_start = current
            slot_end = current + timedelta(minutes=APPOINTMENT_DURATION_MINS)
            free = True

            for event in busy_slots:
                ev_start = datetime.fromisoformat(
                    event["start"].get("dateTime")
                ).astimezone(tz)
                ev_end = datetime.fromisoformat(
                    event["end"].get("dateTime")
                ).astimezone(tz)
                ev_end_buffered = ev_end + timedelta(minutes=BUFFER_MINS)
                if max(slot_start, ev_start) < min(slot_end, ev_end_buffered):
                    free = False
                    break

            if free:
                available.append(slot_start.strftime("%H:%M"))
            current += timedelta(minutes=APPOINTMENT_DURATION_MINS)

        return available
