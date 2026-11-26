"""
app/routers/dashboard.py
-------------------------
Endpoints del panel de administración: estadísticas, reportes y analítica.

Todas las rutas requieren JWT de admin activo (Depends(get_current_admin)).

Rutas:
  GET  /api/dashboard/estadisticas      — resumen + distribuciones (caché 5 min)
  GET  /api/dashboard/citas-proximas    — próximas citas (JOIN, sin N+1)

  POST /api/reportes/personalizado      — generar reporte filtrado
  GET  /api/reportes/descargar/{id}     — descargar CSV
  POST /api/reportes/estadisticas-rango — distribuciones filtradas por rango

  GET  /api/analytics/visitantes        — visitas totales y por página
  GET  /api/analytics/pacientes         — conteos demográficos
  GET  /api/analytics/citas-pendientes  — citas pendientes con datos de paciente

  GET  /api/analisis/distribucion       — registros por día en rango
  GET  /api/analisis/demografia         — demografía en rango
  GET  /api/analisis/reporte/descargar  — CSV filtrado por rango (legado)
"""

from __future__ import annotations

import csv
import io
import logging
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy import case, func
from sqlalchemy.orm import Session

from app.dependencies import get_current_admin, get_db
from app.models.admin import AdminUsuario
from app.models.cita import Cita
from app.models.paciente import Paciente
from app.models.reporte import ReporteGenerado
from app.models.visita import Visita

logger = logging.getLogger(__name__)

from app.utils.query_helpers import (
    citas_con_paciente,
    distribuciones_sql,
    filter_pacientes,
    paginate,
    validate_filters,
)
_HELPERS_OK = True


router = APIRouter(tags=["Dashboard"])
reportes_router = APIRouter(prefix="/api/reportes", tags=["Reportes"])
analytics_router = APIRouter(prefix="/api/analytics", tags=["Analytics"])
analisis_router = APIRouter(prefix="/api/analisis", tags=["Analisis (legado)"])


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------

@router.get("/api/dashboard/estadisticas")
async def obtener_estadisticas(
    db: Session = Depends(get_db),
    _admin: AdminUsuario = Depends(get_current_admin),
) -> dict:
    """Resumen del dashboard con distribuciones — caché gestionada a nivel de servicio."""
    total_pacientes = db.query(func.count(Paciente.id)).scalar() or 0
    total_visitas = db.query(func.count(Visita.id)).scalar() or 0
    citas_pendientes = db.query(func.count(Cita.id)).filter(Cita.estado == "pendiente").scalar() or 0
    citas_completadas = db.query(func.count(Cita.id)).filter(Cita.estado == "completada").scalar() or 0
    fecha_limite = datetime.utcnow() - timedelta(days=30)
    nuevos = db.query(func.count(Paciente.id)).filter(Paciente.fecha_registro >= fecha_limite).scalar() or 0

    if _HELPERS_OK:
        dist = distribuciones_sql(db, Paciente)
    else:
        dist = {"genero": [], "estrato": [], "profesion": [], "por_dia": []}

    return {
        "total_pacientes": total_pacientes,
        "nuevos_pacientes_mes": nuevos,
        "total_visitas": total_visitas,
        "citas_pendientes": citas_pendientes,
        "citas_completadas": citas_completadas,
        "tasa_completacion": round(
            (citas_completadas / (citas_completadas + citas_pendientes + 1)) * 100, 1
        ),
        "distribucion_genero": dist["genero"],
        "distribucion_estrato": dist["estrato"],
        "distribucion_profesion": dist["profesion"],
        "registros_por_dia": dist["por_dia"],
    }


@router.get("/api/dashboard/citas-proximas")
async def citas_proximas(
    db: Session = Depends(get_db),
    _admin: AdminUsuario = Depends(get_current_admin),
) -> list:
    """Próximas 10 citas pendientes/confirmadas con datos de paciente (JOIN único)."""
    if _HELPERS_OK:
        rows = citas_con_paciente(
            db, Cita, Paciente,
            estados=["pendiente", "confirmada"],
            limit=10,
        )
        return [
            {
                "cita_id": cita.id,
                "paciente_nombre": paciente.nombreCompleto,
                "paciente_email": paciente.email,
                "paciente_telefono": paciente.telefono or "",
                "fecha_cita": cita.fecha_cita.isoformat() if cita.fecha_cita else None,
                "estado": cita.estado,
                "estado_pago": cita.estado_pago,
            }
            for cita, paciente in rows
        ]

    # Fallback sin query_helpers
    rows = (
        db.query(Cita, Paciente)
        .join(Paciente, Cita.paciente_id == Paciente.id)
        .filter(Cita.estado.in_(["pendiente", "confirmada"]))
        .order_by(Cita.fecha_cita)
        .limit(10)
        .all()
    )
    return [
        {
            "cita_id": cita.id,
            "paciente_nombre": paciente.nombreCompleto,
            "paciente_email": paciente.email,
            "paciente_telefono": paciente.telefono or "",
            "fecha_cita": cita.fecha_cita.isoformat() if cita.fecha_cita else None,
            "estado": cita.estado,
            "estado_pago": cita.estado_pago,
        }
        for cita, paciente in rows
    ]


# ---------------------------------------------------------------------------
# Reportes
# ---------------------------------------------------------------------------

@reportes_router.post("/personalizado")
async def generar_reporte_personalizado(
    body: dict,
    db: Session = Depends(get_db),
    admin: AdminUsuario = Depends(get_current_admin),
) -> dict:
    """Genera y guarda un reporte filtrado de pacientes."""
    if not _HELPERS_OK:
        raise HTTPException(status_code=503, detail="Motor de reportes no disponible")

    filtros, errores = validate_filters(body)
    if errores:
        raise HTTPException(status_code=400, detail={"error": "Filtros inválidos", "detalles": errores})

    query = filter_pacientes(db.query(Paciente), **filtros)
    pacientes = query.order_by(Paciente.fecha_registro.desc()).all()

    resultado = [_paciente_dict(p) for p in pacientes]

    reporte = ReporteGenerado(
        admin_id=admin.id,
        nombre_reporte=body.get("nombre_reporte", "Reporte sin nombre"),
        filtros=filtros,
        resultado=resultado,
    )
    db.add(reporte)
    db.commit()

    return {
        "reporte_id": reporte.id,
        "total_registros": len(resultado),
        "datos": resultado,
    }


@reportes_router.get("/descargar/{reporte_id}")
async def descargar_reporte(
    reporte_id: int,
    db: Session = Depends(get_db),
    _admin: AdminUsuario = Depends(get_current_admin),
) -> StreamingResponse:
    """Descarga un reporte guardado como CSV."""
    reporte = db.get(ReporteGenerado, reporte_id)
    if not reporte:
        raise HTTPException(status_code=404, detail="Reporte no encontrado")

    output = io.StringIO()
    if reporte.resultado:
        fieldnames = list(reporte.resultado[0].keys())
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(reporte.resultado)

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=reporte.csv"},
    )


@reportes_router.post("/estadisticas-rango")
async def estadisticas_por_rango(
    body: dict,
    db: Session = Depends(get_db),
    _admin: AdminUsuario = Depends(get_current_admin),
) -> dict:
    """Distribuciones + lista paginada filtrada por rango de fechas."""
    if not _HELPERS_OK:
        raise HTTPException(status_code=503, detail="Motor de reportes no disponible")

    filtros, errores = validate_filters(body)
    if errores:
        raise HTTPException(status_code=400, detail={"error": "Filtros inválidos", "detalles": errores})

    page = body.get("page", 1)
    per_page = body.get("per_page", 10)

    dist = distribuciones_sql(db, Paciente, **filtros)
    query = filter_pacientes(
        db.query(Paciente).order_by(Paciente.fecha_registro.desc()), **filtros
    )
    paginado = paginate(query, page=page, per_page=per_page)

    return {
        "total": paginado["total"],
        "page": paginado["page"],
        "pages": paginado["pages"],
        "per_page": paginado["per_page"],
        "pacientes": [_paciente_dict(p) for p in paginado["data"]],
        "distribucion_genero": dist["genero"],
        "distribucion_estrato": dist["estrato"],
        "distribucion_profesion": dist["profesion"],
        "distribucion_edad": dist.get("edad", []),
        "registros_por_dia": dist["por_dia"],
    }


# ---------------------------------------------------------------------------
# Analytics (rutas legado)
# ---------------------------------------------------------------------------

@analytics_router.get("/visitantes")
async def obtener_visitantes(
    fecha_inicio: str | None = Query(None),
    fecha_fin: str | None = Query(None),
    db: Session = Depends(get_db),
) -> dict:
    q = db.query(Visita)
    if fecha_inicio:
        q = q.filter(Visita.fecha_visita >= fecha_inicio)
    if fecha_fin:
        q = q.filter(Visita.fecha_visita <= fecha_fin)
    total = q.count()
    por_pagina = (
        db.query(Visita.pagina, func.count(Visita.id).label("count"))
        .group_by(Visita.pagina)
        .all()
    )
    return {
        "total_visitas": total,
        "por_pagina": [{"pagina": v[0], "count": v[1]} for v in por_pagina],
    }


@analytics_router.get("/pacientes")
async def estadisticas_pacientes(db: Session = Depends(get_db)) -> dict:
    total = db.query(func.count(Paciente.id)).scalar() or 0
    por_genero = (
        db.query(Paciente.genero, func.count(Paciente.id).label("count"))
        .group_by(Paciente.genero)
        .all()
    )
    por_estrato = (
        db.query(Paciente.estrato, func.count(Paciente.id).label("count"))
        .group_by(Paciente.estrato)
        .all()
    )
    return {
        "total_pacientes": total,
        "por_genero": [{"genero": g[0], "count": g[1]} for g in por_genero],
        "por_estrato": [{"estrato": e[0], "count": e[1]} for e in por_estrato],
    }


@analytics_router.get("/citas-pendientes")
async def citas_pendientes_analytics(db: Session = Depends(get_db)) -> list:
    rows = (
        db.query(Cita, Paciente)
        .join(Paciente, Cita.paciente_id == Paciente.id)
        .filter(Cita.estado == "pendiente")
        .order_by(Cita.fecha_cita)
        .all()
    )
    return [
        {
            "cita_id": cita.id,
            "paciente": _paciente_dict(paciente),
            "fecha_cita": cita.fecha_cita.isoformat() if cita.fecha_cita else None,
            "estado": cita.estado,
        }
        for cita, paciente in rows
    ]


# ---------------------------------------------------------------------------
# Analisis legacy (/api/analisis/...)
# ---------------------------------------------------------------------------

def _parse_date_range_params(fecha_inicio: str | None, fecha_fin: str | None):
    if not fecha_inicio or not fecha_fin:
        raise HTTPException(
            status_code=400, detail="Se requieren fecha_inicio y fecha_fin"
        )
    try:
        start = datetime.strptime(fecha_inicio, "%Y-%m-%d").replace(hour=0, minute=0, second=0)
        end = datetime.strptime(fecha_fin, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
        return start, end
    except ValueError:
        raise HTTPException(
            status_code=400, detail="Formato de fecha inválido. Usar YYYY-MM-DD"
        )


@analisis_router.get("/distribucion")
async def get_distribucion(
    fecha_inicio: str | None = Query(None),
    fecha_fin: str | None = Query(None),
    db: Session = Depends(get_db),
) -> dict:
    start, end = _parse_date_range_params(fecha_inicio, fecha_fin)
    results = (
        db.query(
            func.date(Paciente.fecha_registro).label("date"),
            func.count(Paciente.id).label("count"),
        )
        .filter(Paciente.fecha_registro.between(start, end))
        .group_by(func.date(Paciente.fecha_registro))
        .order_by(func.date(Paciente.fecha_registro))
        .all()
    )
    return {"success": True, "data": [{"date": str(r.date), "count": r.count} for r in results]}


@analisis_router.get("/demografia")
async def get_demografia(
    fecha_inicio: str | None = Query(None),
    fecha_fin: str | None = Query(None),
    db: Session = Depends(get_db),
) -> dict:
    start, end = _parse_date_range_params(fecha_inicio, fecha_fin)

    def group_count(field):
        return (
            db.query(field.label("_id"), func.count(Paciente.id).label("count"))
            .filter(Paciente.fecha_registro.between(start, end))
            .group_by(field)
            .all()
        )

    age_boundaries = [18, 25, 35, 45, 55, 65, 100]
    age_case = case(
        *[
            (
                (Paciente.edad >= age_boundaries[i]) & (Paciente.edad < age_boundaries[i + 1]),
                f"{age_boundaries[i]}-{age_boundaries[i + 1] - 1}",
            )
            for i in range(len(age_boundaries) - 1)
        ],
        else_="Otro",
    )
    edad_results = (
        db.query(age_case.label("_id"), func.count(Paciente.id).label("count"))
        .filter(Paciente.fecha_registro.between(start, end))
        .group_by(age_case)
        .all()
    )

    return {
        "success": True,
        "data": {
            "genero": [{"_id": r._id, "count": r.count} for r in group_count(Paciente.genero)],
            "estrato": [{"_id": r._id, "count": r.count} for r in group_count(Paciente.estrato)],
            "profesion": [{"_id": r._id, "count": r.count} for r in group_count(Paciente.profesion)],
            "edad": [{"_id": r._id, "count": r.count} for r in edad_results],
        },
    }


@analisis_router.get("/reporte/descargar")
async def descargar_reporte_legacy(
    fecha_inicio: str | None = Query(None),
    fecha_fin: str | None = Query(None),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    start, end = _parse_date_range_params(fecha_inicio, fecha_fin)
    pacientes = db.query(Paciente).filter(Paciente.fecha_registro.between(start, end)).all()
    if not pacientes:
        raise HTTPException(status_code=404, detail="No hay datos en el rango seleccionado.")

    data = [_paciente_dict(p) for p in pacientes]
    output = io.StringIO()
    writer = csv.writer(output)
    headers = list(data[0].keys())
    writer.writerow(headers)
    for row in data:
        writer.writerow([row.get(h, "") for h in headers])
    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=reporte_pacientes.csv"},
    )


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------

def _paciente_dict(p: Paciente) -> dict:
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
