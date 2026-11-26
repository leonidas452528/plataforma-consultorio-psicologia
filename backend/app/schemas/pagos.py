"""
app/schemas/pagos.py
--------------------
Schemas Pydantic para el flujo de pagos ePayco.

Flujo:
    1. Cliente llama POST /api/pagos/crear → recibe CrearPagoResponse
    2. Cliente abre modal ePayco con los datos del checkout
    3. ePayco llama POST /api/pagos/confirmacion (webhook) → sin schema de request (form data)
    4. Cliente hace poll GET /api/pagos/estado/{cita_id} → EstadoPagoResponse
    5. Admin consulta GET /api/pagos/citas → CitaPagoListResponse

Jerarquía:
    CrearPagoRequest       ← datos para crear cita pendiente + iniciar pago
    CrearPagoResponse      ← cita_id + datos de checkout para ePayco.js
    EstadoPagoResponse     ← estado actual del pago (para polling)
    CitaPagoListResponse   ← lista paginada de citas con pago (panel admin)
"""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.cita import CitaPagoResponse
from app.schemas.common import PaginatedResponse


# ---------------------------------------------------------------------------
# Crear pago — solicitud del cliente
# ---------------------------------------------------------------------------

class CrearPagoRequest(BaseModel):
    """
    Datos enviados por el frontend para iniciar el flujo de pago.
    El paciente puede ya existir (paciente_id) o ser nuevo (datos inline).
    """
    # Identificación del paciente
    paciente_id: Optional[int] = Field(
        None, description="ID si el paciente ya existe en el sistema"
    )

    # Datos inline para pacientes nuevos (sin cuenta previa)
    nombre: Optional[str] = Field(None, max_length=255)
    email: Optional[EmailStr] = None
    telefono: Optional[str] = Field(None, max_length=20)

    # Fecha deseada de la cita
    fecha_cita: Optional[datetime] = None

    # Seguridad
    captcha_token: Optional[str] = Field(
        None, description="Token hCaptcha — requerido en producción"
    )


# ---------------------------------------------------------------------------
# Crear pago — respuesta al cliente
# ---------------------------------------------------------------------------

class CheckoutData(BaseModel):
    """Datos que el frontend pasa a ePayco.checkout para abrir el modal."""
    public_key: str
    amount: int = Field(..., description="Monto en COP")
    tax: int = 0
    tax_base: int = Field(..., description="Base gravable = amount cuando tax=0")
    currency: str = "COP"
    country: str = "CO"
    description: str
    invoice: str = Field(..., description="Referencia única de la cita (cita_id)")
    name: str = Field(..., description="Nombre del paciente")
    email: str
    cell_phone: Optional[str] = None
    test: bool = True
    response: str = Field(..., description="URL de respuesta post-pago")
    confirmation: str = Field(..., description="URL del webhook de confirmación")
    method_enabled: List[str] = Field(
        default_factory=lambda: ["CARD", "PSE", "EFECTY"],
        description="Métodos de pago habilitados"
    )


class CrearPagoResponse(BaseModel):
    """Respuesta tras crear la cita pendiente y preparar el checkout."""
    success: bool = True
    cita_id: int
    monto: int = Field(..., description="Monto en COP")
    checkout: CheckoutData


# ---------------------------------------------------------------------------
# Estado del pago — polling del frontend
# ---------------------------------------------------------------------------

class EstadoPagoResponse(BaseModel):
    """
    Respuesta del endpoint GET /api/pagos/estado/{cita_id}.
    El frontend hace polling cada 3 s hasta que estado_pago != 'pendiente'.
    """
    cita_id: int
    estado: str = Field(..., description="Estado de la cita: pendiente | confirmada | cancelada")
    estado_pago: str = Field(
        ..., description="Estado del pago: pendiente | aprobado | rechazado | fallido | expirado"
    )
    monto: Optional[int] = None
    metodo_pago: Optional[str] = None
    fecha_cita: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Panel admin — lista de citas con pago
# ---------------------------------------------------------------------------

class CitaPagoListResponse(BaseModel):
    """
    Respuesta del endpoint GET /api/pagos/citas (panel admin).
    Lista paginada de citas con información de pago y datos del paciente.
    """
    model_config = ConfigDict(arbitrary_types_allowed=True)

    data: List[CitaPagoResponse]
    total: int
    page: int
    per_page: int
    pages: int
