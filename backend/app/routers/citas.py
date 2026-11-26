"""
app/routers/citas.py
---------------------
Endpoints de citas y disponibilidad de calendario.

Rutas:
  POST   /api/citas                     — crear cita
  GET    /api/citas                     — listar citas (con filtro ?estado=)
  PATCH  /api/citas/{id}               — actualizar estado
  GET    /api/calendar/availability    — horarios disponibles
  POST   /api/calendar/book            — agendar cita directamente en Calendar
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from app.dependencies import get_calendar, get_db
from app.models.cita import Cita
from app.models.paciente import Paciente
from app.schemas.cita import CitaCreate, CitaResponse, CitaUpdate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/citas", tags=["Citas"])
calendar_router = APIRouter(prefix="/api/calendar", tags=["Calendario"])


# ---------------------------------------------------------------------------
# CRUD Citas
# ---------------------------------------------------------------------------

@router.post("", response_model=CitaResponse, status_code=status.HTTP_201_CREATED)
async def crear_cita(
    body: CitaCreate,
    request: Request,
    db: Session = Depends(get_db),
) -> CitaResponse:
    """Crea una cita y opcionalmente la agenda en Google Calendar."""
    paciente = db.get(Paciente, body.paciente_id)
    if not paciente:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")

    google_event_id = None
    calendar_manager = get_calendar(request)

    if calendar_manager and calendar_manager.is_available() and body.fecha_cita:
        try:
            start_iso = body.fecha_cita.isoformat()
            end_iso = (body.fecha_cita + timedelta(hours=1)).isoformat()
            event = await calendar_manager.create_event(
                summary=f"Cita: {paciente.nombreCompleto}",
                start_time=start_iso,
                end_time=end_iso,
                timezone="America/Bogota",
                attendees=[paciente.email],
                description=paciente.motivoConsulta,
            )
            google_event_id = event.get("id") if event else None
        except Exception as exc:
            logger.warning("No se pudo agendar en Calendar: %s", exc)

    try:
        cita = Cita(
            paciente_id=body.paciente_id,
            fecha_cita=body.fecha_cita,
            google_event_id=google_event_id,
            estado="pendiente",
        )
        db.add(cita)
        db.commit()
        db.refresh(cita)
        return cita
    except Exception as exc:
        db.rollback()
        logger.error("Error creando cita: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("", response_model=List[CitaResponse])
async def listar_citas(
    estado: Optional[str] = Query(None),
    db: Session = Depends(get_db),
) -> List[CitaResponse]:
    """Lista citas, con filtro opcional por estado."""
    q = db.query(Cita)
    if estado:
        q = q.filter(Cita.estado == estado)
    return q.all()


@router.patch("/{cita_id}", response_model=CitaResponse)
async def actualizar_cita(
    cita_id: int,
    body: CitaUpdate,
    db: Session = Depends(get_db),
) -> CitaResponse:
    """Actualiza el estado de una cita."""
    cita = db.get(Cita, cita_id)
    if not cita:
        raise HTTPException(status_code=404, detail="Cita no encontrada")
    if body.estado is not None:
        cita.estado = body.estado
    if body.estado_pago is not None:
        cita.estado_pago = body.estado_pago
    db.commit()
    db.refresh(cita)
    return cita


# ---------------------------------------------------------------------------
# Disponibilidad y agendamiento directo
# ---------------------------------------------------------------------------

@calendar_router.get("/availability")
async def get_availability(
    request: Request,
    date: str = Query(..., description="Fecha YYYY-MM-DD"),
    calendar_id: Optional[str] = Query(None),
) -> dict:
    """Devuelve los horarios disponibles para una fecha."""
    calendar_manager = get_calendar(request)
    if not calendar_manager or not calendar_manager.is_available():
        raise HTTPException(
            status_code=503,
            detail="Servicio de calendario no disponible.",
        )
    try:
        slots = await calendar_manager.get_availability(date, calendar_id=calendar_id)
        return {"success": True, "available_slots": slots}
    except Exception as exc:
        logger.error("Error obteniendo disponibilidad: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=500, detail="Error al procesar disponibilidad."
        ) from exc


@calendar_router.post("/book")
async def book_appointment(
    request: Request,
    body: dict,
    db: Session = Depends(get_db),
) -> dict:
    """
    Agenda una cita directamente en Google Calendar (sin flujo de pago).
    Usado por el formulario de agendamiento simple.

    Body: {nombreCompleto, email, date, slot, motivoConsulta?, calendar_id?}
    """
    calendar_manager = get_calendar(request)
    required = ["nombreCompleto", "email", "date", "slot"]
    missing = [f for f in required if not body.get(f)]
    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Faltan campos requeridos: {', '.join(missing)}",
        )
    if not calendar_manager or not calendar_manager.is_available():
        raise HTTPException(
            status_code=503,
            detail="Servicio de calendario no disponible.",
        )

    try:
        date_dt = datetime.strptime(body["date"], "%Y-%m-%d")
        hour, minute = map(int, body["slot"].split(":"))
        start_dt = date_dt.replace(hour=hour, minute=minute)
        end_dt = start_dt + timedelta(hours=1)

        await calendar_manager.create_event(
            summary=f"Cita con {body['nombreCompleto']}",
            start_time=start_dt.isoformat(),
            end_time=end_dt.isoformat(),
            timezone="America/Bogota",
            attendees=[body["email"]],
            description=f"Motivo: {body.get('motivoConsulta', 'No especificado')}",
            calendar_id=body.get("calendar_id"),
        )
        return {
            "success": True,
            "message": f"Cita para {body['nombreCompleto']} agendada con éxito.",
        }
    except Exception as exc:
        logger.error("Error al agendar cita: %s", exc, exc_info=True)
        raise HTTPException(
            status_code=500, detail="Error al crear el evento en el calendario."
        ) from exc
