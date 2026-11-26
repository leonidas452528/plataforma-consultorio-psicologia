"""
app/schemas/paciente.py
-----------------------
Schemas Pydantic para la entidad Paciente.

Jerarquía:
    PacienteBase          ← campos compartidos (sin id ni timestamps)
      └─ PacienteCreate   ← para POST /api/submit (incluye captcha_token)
      └─ PacienteUpdate   ← para PATCH (todos los campos opcionales)
    PacienteResponse      ← lo que devuelve la API (incluye id + fecha_registro)
"""

from __future__ import annotations

from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


GENEROS_VALIDOS = {"hombre", "mujer", "otro"}


# ---------------------------------------------------------------------------
# Helpers de normalización (mode='before' — corren antes de la validación de tipo)
# ---------------------------------------------------------------------------

def _empty_to_none(v: Any) -> Any:
    """Convierte strings vacíos o solo espacios a None."""
    if isinstance(v, str) and v.strip() == "":
        return None
    return v


def _str_to_int(v: Any) -> Any:
    """Convierte string numérico a int; string vacío a None; None pasa tal cual."""
    if v is None:
        return None
    if isinstance(v, str):
        v = v.strip()
        if v == "":
            return None
        try:
            return int(v)
        except ValueError:
            return v   # dejar que Pydantic genere el error de tipo apropiado
    return v


# ---------------------------------------------------------------------------
# Base — campos compartidos entre Create y Response
# ---------------------------------------------------------------------------

class PacienteBase(BaseModel):
    nombreCompleto: str = Field(..., min_length=2, max_length=255)
    email: EmailStr
    telefono: Optional[str] = Field(None, max_length=20)
    edad: Optional[int] = Field(None, ge=1, le=120)
    genero: Optional[str] = Field(None, description="hombre | mujer | otro")
    estrato: Optional[str] = Field(None, description="1-6")
    profesion: Optional[str] = Field(None, max_length=255)
    facultad: Optional[str] = Field(None, max_length=255)
    semestre: Optional[int] = Field(None, ge=1, le=12)
    motivoConsulta: Optional[str] = None

    # --- Normalización pre-validación (frontend envía strings vacíos y números como string) ---

    @field_validator("edad", "semestre", mode="before")
    @classmethod
    def coerce_int(cls, v: Any) -> Any:
        result = _str_to_int(v)
        # Valor 0 o negativo no tiene sentido para edad/semestre — tratar como None
        if isinstance(result, int) and result <= 0:
            return None
        return result

    @field_validator("telefono", "profesion", "facultad", "motivoConsulta", mode="before")
    @classmethod
    def coerce_str(cls, v: Any) -> Any:
        return _empty_to_none(v)

    @field_validator("estrato", mode="before")
    @classmethod
    def coerce_estrato(cls, v: Any) -> Any:
        """estrato puede venir como int desde la BD (ej. 3) o string desde el frontend."""
        if isinstance(v, int):
            return str(v)
        return _empty_to_none(v)

    @field_validator("genero", mode="before")
    @classmethod
    def coerce_genero(cls, v: Any) -> Any:
        v = _empty_to_none(v)
        if v is not None and v not in GENEROS_VALIDOS:
            # Tolerar valores no esperados (no bloquear el registro)
            return None
        return v


# ---------------------------------------------------------------------------
# Create — formulario público /api/submit
# ---------------------------------------------------------------------------

class PacienteCreate(PacienteBase):
    """
    Schema de entrada para el formulario de registro público.
    captcha_token se valida en el servicio y no se almacena en BD.
    """
    captcha_token: Optional[str] = Field(None, description="Token hCaptcha")


# ---------------------------------------------------------------------------
# Update — PATCH parcial (todos los campos opcionales)
# ---------------------------------------------------------------------------

class PacienteUpdate(BaseModel):
    nombreCompleto: Optional[str] = Field(None, min_length=2, max_length=255)
    email: Optional[EmailStr] = None
    telefono: Optional[str] = Field(None, max_length=20)
    edad: Optional[int] = Field(None, ge=1, le=120)
    genero: Optional[str] = None
    estrato: Optional[str] = None
    profesion: Optional[str] = None
    facultad: Optional[str] = None
    semestre: Optional[int] = Field(None, ge=1, le=12)
    motivoConsulta: Optional[str] = None

    @field_validator("edad", "semestre", mode="before")
    @classmethod
    def coerce_int(cls, v: Any) -> Any:
        return _str_to_int(v)


# ---------------------------------------------------------------------------
# Response — lo que devuelve la API
# ---------------------------------------------------------------------------

class PacienteResponse(PacienteBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    fecha_registro: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Summary — versión reducida para listas
# ---------------------------------------------------------------------------

class PacienteSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombreCompleto: str
    email: str
    telefono: Optional[str] = None
    genero: Optional[str] = None
    estrato: Optional[str] = None
    profesion: Optional[str] = None
    fecha_registro: Optional[datetime] = None
