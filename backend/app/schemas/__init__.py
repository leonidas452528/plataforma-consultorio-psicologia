"""
app/schemas/__init__.py
-----------------------
Re-exporta todos los schemas Pydantic para acceso centralizado.

Uso:
    from app.schemas import PacienteResponse, CitaCreate, TokenResponse
"""

from app.schemas.auth import (
    AdminCreate,
    AdminResponse,
    AdminUpdate,
    GoogleLoginRequest,
    LoginRequest,
    TokenResponse,
)
from app.schemas.cita import (
    CitaBase,
    CitaConPaciente,
    CitaCreate,
    CitaPagoResponse,
    CitaResponse,
    CitaUpdate,
    PacienteEnCita,
)
from app.schemas.common import (
    DistribucionItem,
    ErrorResponse,
    FiltrosPacientes,
    MessageResponse,
    PaginatedResponse,
    RegistroDiaItem,
)
from app.schemas.paciente import (
    PacienteBase,
    PacienteCreate,
    PacienteResponse,
    PacienteSummary,
    PacienteUpdate,
)
from app.schemas.pagos import (
    CheckoutData,
    CitaPagoListResponse,
    CrearPagoRequest,
    CrearPagoResponse,
    EstadoPagoResponse,
)
from app.schemas.reporte import (
    EstadisticasRangoResponse,
    EstadisticasResponse,
    ReporteCreate,
    ReporteResponse,
)

__all__ = [
    # auth
    "LoginRequest",
    "GoogleLoginRequest",
    "TokenResponse",
    "AdminResponse",
    "AdminCreate",
    "AdminUpdate",
    # cita
    "CitaBase",
    "CitaCreate",
    "CitaUpdate",
    "CitaResponse",
    "CitaConPaciente",
    "PacienteEnCita",
    "CitaPagoResponse",
    # common
    "MessageResponse",
    "ErrorResponse",
    "PaginatedResponse",
    "FiltrosPacientes",
    "DistribucionItem",
    "RegistroDiaItem",
    # paciente
    "PacienteBase",
    "PacienteCreate",
    "PacienteUpdate",
    "PacienteResponse",
    "PacienteSummary",
    # pagos
    "CrearPagoRequest",
    "CrearPagoResponse",
    "CheckoutData",
    "EstadoPagoResponse",
    "CitaPagoListResponse",
    # reporte
    "ReporteCreate",
    "ReporteResponse",
    "EstadisticasResponse",
    "EstadisticasRangoResponse",
]
