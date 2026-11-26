"""
app/schemas/common.py
---------------------
Schemas reutilizables en múltiples endpoints:
  - MessageResponse    → respuestas simples {"success": true, "message": "..."}
  - PaginatedResponse  → wrapper genérico paginado
  - FiltrosPacientes   → parámetros de filtrado para reportes y dashboard
  - DistribucionItem   → un ítem de gráfica (label + valor)
"""

from __future__ import annotations

from datetime import date
from typing import Any, Dict, Generic, List, Optional, TypeVar

from pydantic import BaseModel, ConfigDict, Field, field_validator

T = TypeVar("T")

GENEROS_VALIDOS = {"hombre", "mujer", "otro"}


# ---------------------------------------------------------------------------
# Respuestas simples
# ---------------------------------------------------------------------------

class MessageResponse(BaseModel):
    success: bool = True
    message: str


class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    detalles: Optional[List[str]] = None


# ---------------------------------------------------------------------------
# Paginación genérica
# PaginatedResponse[PacienteResponse] genera automáticamente el schema correcto
# ---------------------------------------------------------------------------

class PaginatedResponse(BaseModel, Generic[T]):
    """
    Wrapper de paginación reutilizable para cualquier tipo.

    Ejemplo de uso en un router:
        return PaginatedResponse[PacienteResponse](
            data=pacientes,
            total=total,
            page=page,
            per_page=per_page,
            pages=pages,
        )
    """

    model_config = ConfigDict(arbitrary_types_allowed=True)

    data: List[T]
    total: int
    page: int
    per_page: int
    pages: int


# ---------------------------------------------------------------------------
# Filtros de pacientes — compartido por reportes, dashboard y analítica
# ---------------------------------------------------------------------------

class FiltrosPacientes(BaseModel):
    """
    Parámetros de filtrado para endpoints de búsqueda de pacientes.
    Todos los campos son opcionales — solo se aplican los que no son None.

    Compatibilidad con query_helpers.filter_pacientes() y validate_filters().
    """

    genero: Optional[str] = Field(None, description="hombre | mujer | otro")
    estrato: Optional[str] = Field(None, description="1-6")
    profesion: Optional[str] = Field(None, max_length=100)
    facultad: Optional[str] = Field(None, max_length=100)
    edad_min: Optional[int] = Field(None, ge=1, le=120)
    edad_max: Optional[int] = Field(None, ge=1, le=120)
    fecha_inicio: Optional[date] = None
    fecha_fin: Optional[date] = None
    page: int = Field(1, ge=1)
    per_page: int = Field(10, ge=1, le=100)
    nombre_reporte: Optional[str] = Field(None, max_length=255)

    @field_validator("genero")
    @classmethod
    def validar_genero(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in GENEROS_VALIDOS:
            raise ValueError(f"genero debe ser uno de: {GENEROS_VALIDOS}")
        return v

    @field_validator("edad_max")
    @classmethod
    def edad_max_mayor_que_min(cls, v: Optional[int], info) -> Optional[int]:
        edad_min = info.data.get("edad_min")
        if v is not None and edad_min is not None and v < edad_min:
            raise ValueError("edad_max debe ser mayor o igual que edad_min")
        return v

    def to_query_kwargs(self) -> Dict[str, Any]:
        """
        Convierte el schema a kwargs para filter_pacientes() de query_helpers.

        Ejemplo:
            filtros = FiltrosPacientes(genero='mujer', fecha_inicio=date(2025,1,1))
            q = filter_pacientes(Paciente.query, **filtros.to_query_kwargs())
        """
        data: Dict[str, Any] = {}
        if self.genero:
            data["genero"] = self.genero
        if self.estrato:
            data["estrato"] = self.estrato
        if self.profesion:
            data["profesion"] = self.profesion
        if self.facultad:
            data["facultad"] = self.facultad
        if self.edad_min is not None:
            data["edad_min"] = self.edad_min
        if self.edad_max is not None:
            data["edad_max"] = self.edad_max
        if self.fecha_inicio:
            data["fecha_inicio"] = str(self.fecha_inicio)
        if self.fecha_fin:
            data["fecha_fin"] = str(self.fecha_fin)
        return data


# ---------------------------------------------------------------------------
# Items para gráficas de distribución
# ---------------------------------------------------------------------------

class DistribucionItem(BaseModel):
    """Un punto de datos para gráficas de barras / torta."""
    label: str
    count: int


class RegistroDiaItem(BaseModel):
    """Un punto de la gráfica de línea de registros por día."""
    date: str
    count: int
