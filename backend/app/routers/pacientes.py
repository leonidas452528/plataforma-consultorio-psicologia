"""
app/routers/pacientes.py
-------------------------
Endpoints de pacientes.

Rutas:
  POST /api/pacientes          — crear paciente (CRUD)
  GET  /api/pacientes          — listar todos
  GET  /api/pacientes/{id}     — obtener por ID
  POST /api/submit             — alias legado (formulario de contacto / registro)
"""

from __future__ import annotations

import logging
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.dependencies import get_db
from app.models.paciente import Paciente
from app.schemas.common import MessageResponse
from app.schemas.paciente import PacienteCreate, PacienteResponse
from app.services.captcha import verify_captcha

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/pacientes", tags=["Pacientes"])
submit_router = APIRouter(tags=["Legado"])


# ---------------------------------------------------------------------------
# CRUD
# ---------------------------------------------------------------------------

@router.post("", response_model=PacienteResponse, status_code=status.HTTP_201_CREATED)
async def crear_paciente(
    body: PacienteCreate,
    db: Session = Depends(get_db),
) -> PacienteResponse:
    """Registra un nuevo paciente."""
    try:
        p = Paciente(
            nombreCompleto=body.nombreCompleto,
            email=body.email,
            telefono=body.telefono,
            edad=body.edad,
            genero=body.genero,
            estrato=body.estrato,
            profesion=body.profesion,
            facultad=body.facultad,
            semestre=body.semestre,
            motivoConsulta=body.motivoConsulta,
        )
        db.add(p)
        db.commit()
        db.refresh(p)
        logger.info("Paciente registrado ID=%d", p.id)
        return p
    except Exception as exc:
        db.rollback()
        logger.error("Error registrando paciente: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("", response_model=List[PacienteResponse])
async def listar_pacientes(db: Session = Depends(get_db)) -> List[PacienteResponse]:
    """Devuelve todos los pacientes."""
    return db.query(Paciente).all()


@router.get("/{paciente_id}", response_model=PacienteResponse)
async def obtener_paciente(
    paciente_id: int,
    db: Session = Depends(get_db),
) -> PacienteResponse:
    """Obtiene un paciente por ID."""
    p = db.get(Paciente, paciente_id)
    if not p:
        raise HTTPException(status_code=404, detail="Paciente no encontrado")
    return p


# ---------------------------------------------------------------------------
# Ruta legado: POST /api/submit
# ---------------------------------------------------------------------------

@submit_router.post("/api/submit", response_model=MessageResponse)
async def handle_submission(
    data: PacienteCreate,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """
    Ruta de compatibilidad del formulario de contacto del frontend.
    Rate limit aplicado globalmente (200/min). CAPTCHA protege contra bots.
    """
    if not await verify_captcha(data.captcha_token):
        raise HTTPException(status_code=400, detail="Verificación CAPTCHA fallida")

    try:
        p = Paciente(
            nombreCompleto=data.nombreCompleto,
            email=data.email,
            telefono=data.telefono,
            edad=data.edad,
            genero=data.genero,
            estrato=data.estrato,
            profesion=data.profesion,
            facultad=data.facultad or None,
            semestre=data.semestre,
            motivoConsulta=data.motivoConsulta,
        )
        db.add(p)
        db.commit()
        logger.info("Paciente registrado via /api/submit ID=%d", p.id)
        return MessageResponse(success=True, message="Datos guardados correctamente.")
    except Exception as exc:
        db.rollback()
        logger.error("Error en /api/submit: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Error interno") from exc


@submit_router.get("/api/pacientes", include_in_schema=False)
async def get_pacientes_legacy(db: Session = Depends(get_db)):
    """Alias legado — retorna lista en el formato {success, data} original."""
    pacientes = db.query(Paciente).all()
    return {"success": True, "data": [_to_dict(p) for p in pacientes]}


def _to_dict(p: Paciente) -> dict:
    return {
        "id": p.id,
        "nombreCompleto": p.nombreCompleto,
        "email": p.email,
        "telefono": p.telefono,
        "edad": p.edad,
        "genero": p.genero,
        "estrato": p.estrato,
        "profesion": p.profesion,
        "facultad": p.facultad,
        "semestre": p.semestre,
        "motivoConsulta": p.motivoConsulta,
        "fecha_registro": p.fecha_registro.isoformat() if p.fecha_registro else None,
    }
