"""
app/schemas/cita.py
-------------------
Schemas Pydantic para la entidad Cita.

Jerarquía:
    CitaBase              ← campos compartidos
      └─ CitaCreate       ← para crear cita (admin/calendar)
      └─ CitaUpdate       ← PATCH de estado
    CitaResponse          ← respuesta con id y timestamps
    CitaConPaciente       ← JOIN cita + datos del paciente (dashboard)
    CitaPagoResponse      ← para el panel de pagos ePayco del admin
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.paciente import PacienteSummary

ESTADOS_CITA_VALIDOS = {"pendiente", "confirmada", "cancelada", "completada"}
ESTADOS_PAGO_VALIDOS = {"pendiente", "aprobado", "rechazado", "fallido", "expirado"}


# ---------------------------------------------------------------------------
# Base
# ---------------------------------------------------------------------------

class CitaBase(BaseModel):
    fecha_cita: Optional[datetime] = None
    estado: str = Field("pendiente", description="pendiente | confirmada | cancelada | completada")
    google_event_id: Optional[str] = None
    monto: Optional[int] = Field(None, description="Monto en COP")
    epayco_ref: Optional[str] = None
    metodo_pago: Optional[str] = None
    estado_pago: str = Field("pendiente", description="pendiente | aprobado | rechazado | fallido | expirado")


# ---------------------------------------------------------------------------
# Create
# ---------------------------------------------------------------------------

class CitaCreate(BaseModel):
    """Creación manual de cita desde el panel admin."""
    paciente_id: int
    fecha_cita: Optional[datetime] = None
    google_event_id: Optional[str] = None


# ---------------------------------------------------------------------------
# Update
# ---------------------------------------------------------------------------

class CitaUpdate(BaseModel):
    """PATCH parcial — solo los campos que se desean cambiar."""
    estado: Optional[str] = Field(None, description="pendiente | confirmada | cancelada | completada")
    estado_pago: Optional[str] = None
    google_event_id: Optional[str] = None
    epayco_ref: Optional[str] = None
    metodo_pago: Optional[str] = None
    monto: Optional[int] = None


# ---------------------------------------------------------------------------
# Response
# ---------------------------------------------------------------------------

class CitaResponse(CitaBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    paciente_id: int
    fecha_creacion: datetime


# ---------------------------------------------------------------------------
# JOIN cita + paciente — para el dashboard (evita N+1 en serialización)
# ---------------------------------------------------------------------------

class CitaConPaciente(BaseModel):
    """
    Schema para el endpoint /api/dashboard/citas-proximas.
    Combina campos de Cita con resumen del Paciente en un solo objeto.
    """

    model_config = ConfigDict(from_attributes=True)

    cita_id: int
    fecha_cita: Optional[datetime]
    estado: str
    estado_pago: str
    paciente_nombre: str
    paciente_email: str
    paciente_telefono: str


# ---------------------------------------------------------------------------
# Panel de pagos ePayco (admin) — /api/pagos/citas
# ---------------------------------------------------------------------------

class PacienteEnCita(BaseModel):
    """Datos del paciente embebidos en CitaPagoResponse."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombreCompleto: str
    email: str
    telefono: Optional[str] = None


class CitaPagoResponse(BaseModel):
    """
    Schema de salida para el panel de citas con estado de pago en el dashboard.
    Replica exactamente el JSON que devuelve el endpoint Flask actual.
    """

    model_config = ConfigDict(from_attributes=True)

    cita_id: int
    fecha_cita: Optional[datetime]
    fecha_creacion: datetime
    estado: str
    estado_pago: str
    monto: Optional[int]
    epayco_ref: Optional[str]
    metodo_pago: Optional[str]
    paciente: PacienteEnCita
