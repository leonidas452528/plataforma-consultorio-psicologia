"""
app/schemas/reporte.py
----------------------
Schemas Pydantic para reportes y estadísticas.

Jerarquía:
    ReporteCreate           ← parámetros para generar un reporte
    ReporteResponse         ← reporte guardado (con id y metadatos)
    EstadisticasResponse    ← dashboard resumen (conteos + distribuciones)
    EstadisticasRangoResponse ← estadísticas filtradas por fecha/criterio
    DistribucionResponse    ← un bloque de distribución (genero, estrato, etc.)
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import DistribucionItem, PaginatedResponse, RegistroDiaItem
from app.schemas.paciente import PacienteSummary


# ---------------------------------------------------------------------------
# Reporte guardado
# ---------------------------------------------------------------------------

class ReporteCreate(BaseModel):
    """Parámetros para crear y guardar un reporte personalizado."""
    nombre_reporte: str = Field(..., min_length=1, max_length=255)
    genero: Optional[str] = None
    estrato: Optional[str] = None
    profesion: Optional[str] = None
    facultad: Optional[str] = None
    edad_min: Optional[int] = Field(None, ge=1, le=120)
    edad_max: Optional[int] = Field(None, ge=1, le=120)
    fecha_inicio: Optional[date] = None
    fecha_fin: Optional[date] = None


class ReporteResponse(BaseModel):
    """Schema de salida para un reporte guardado en BD."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre_reporte: str
    fecha_creacion: datetime
    total_registros: Optional[int] = None
    parametros: Optional[Dict[str, Any]] = None

    # Datos del reporte (pacientes paginados)
    data: Optional[List[PacienteSummary]] = None


# ---------------------------------------------------------------------------
# Estadísticas del dashboard
# ---------------------------------------------------------------------------

class EstadisticasResponse(BaseModel):
    """
    Respuesta del endpoint GET /api/dashboard/estadisticas.
    Equivalente al JSON que producía el endpoint Flask.
    """
    total_pacientes: int
    citas_pendientes: int
    citas_hoy: int

    # Distribuciones para gráficas
    por_genero: List[DistribucionItem] = []
    por_estrato: List[DistribucionItem] = []
    por_profesion: List[DistribucionItem] = []
    registros_por_dia: List[RegistroDiaItem] = []


class EstadisticasRangoResponse(BaseModel):
    """
    Respuesta del endpoint POST /api/reportes/estadisticas-rango.
    Incluye datos paginados + distribuciones filtradas.
    """
    # Paginación de pacientes
    pacientes: PaginatedResponse[PacienteSummary]

    # Resumen numérico
    total_en_rango: int
    nueva_en_rango: int = Field(0, description="Pacientes nuevos en el rango de fecha")

    # Distribuciones para gráficas (dentro del rango)
    por_genero: List[DistribucionItem] = []
    por_estrato: List[DistribucionItem] = []
    por_profesion: List[DistribucionItem] = []
    registros_por_dia: List[RegistroDiaItem] = []

    # Filtros aplicados (para que el cliente los muestre)
    filtros_aplicados: Dict[str, Any] = {}
    advertencias: List[str] = Field(
        default_factory=list,
        description="Advertencias de validación (filtros ignorados, etc.)"
    )
