"""
app/utils/query_helpers.py
---------------------------
Versión FastAPI-compatible de query_helpers.py (sin dependencias Flask).

Diferencias respecto al original (backend/query_helpers.py):
  - Eliminado: `from flask import request, g`
  - Eliminado: `track_performance` (reemplazado por SecurityHeadersMiddleware)
  - `get_by_id` / `get_paciente_por_email` / `buscar_pacientes` usan
    db.query() en vez de Model.query (compatible con SQLAlchemy 2.0)
  - `filter_pacientes` recibe el modelo Paciente como parámetro
    en vez de importarlo desde app (evita import circular)
  - `distribuciones_sql` y `citas_con_paciente` usan db.query() directamente

Uso:
    from app.utils.query_helpers import (
        filter_pacientes, paginate, distribuciones_sql,
        citas_con_paciente, validate_filters,
    )
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from sqlalchemy import func, case
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constantes de validación
# ---------------------------------------------------------------------------
GENEROS_VALIDOS = {"hombre", "mujer", "otro"}
MAX_PER_PAGE = 100


# ---------------------------------------------------------------------------
# 1. Búsqueda por clave
# ---------------------------------------------------------------------------

def get_by_id(db: Session, model, record_id: int):
    """Busca por PK usando db.get() — O(1) via índice primario."""
    return db.get(model, record_id)


def get_paciente_por_email(db: Session, Paciente, email: str):
    """Busca el paciente más reciente con ese email (índice idx_email, B-tree)."""
    return (
        db.query(Paciente)
        .filter_by(email=email)
        .order_by(Paciente.id.desc())
        .first()
    )


def buscar_pacientes(db: Session, Paciente, termino: str, limit: int = 20):
    """Búsqueda LIKE en nombre y email. Para >50k filas considerar FULLTEXT."""
    t = f"%{termino.strip()[:100]}%"
    return (
        db.query(Paciente)
        .filter(
            Paciente.nombreCompleto.ilike(t) | Paciente.email.ilike(t)
        )
        .order_by(Paciente.fecha_registro.desc())
        .limit(limit)
        .all()
    )


# ---------------------------------------------------------------------------
# 2. Filtrado dinámico
# ---------------------------------------------------------------------------

def filter_pacientes(
    query,
    Paciente=None,
    *,
    genero=None,
    estrato=None,
    profesion=None,
    facultad=None,
    edad_min=None,
    edad_max=None,
    fecha_inicio=None,
    fecha_fin=None,
):
    """
    Aplica filtros opcionales a un query de Paciente.

    Args:
        query: SQLAlchemy Query ya iniciado (ej. db.query(Paciente)).
        Paciente: Clase del modelo. Si el query ya es sobre Paciente se puede
                  omitir para filtros de fecha/edad que necesitan la clase.
    """
    # Inferir la entidad del query si no se pasa explícitamente
    P = Paciente
    if P is None:
        # Intentar obtenerla del query
        try:
            P = query.column_descriptions[0]["entity"]
        except Exception:
            pass

    if genero:
        query = query.filter_by(genero=genero)
    if estrato:
        query = query.filter_by(estrato=estrato)
    if profesion:
        query = query.filter_by(profesion=profesion)
    if facultad:
        query = query.filter_by(facultad=facultad)
    if P is not None:
        if edad_min is not None:
            query = query.filter(P.edad >= int(edad_min))
        if edad_max is not None:
            query = query.filter(P.edad <= int(edad_max))
        if fecha_inicio:
            fi = _parse_date(fecha_inicio, end_of_day=False)
            if fi:
                query = query.filter(P.fecha_registro >= fi)
        if fecha_fin:
            ff = _parse_date(fecha_fin, end_of_day=True)
            if ff:
                query = query.filter(P.fecha_registro <= ff)
    return query


def _parse_date(value: str, end_of_day: bool = False) -> datetime | None:
    """Convierte 'YYYY-MM-DD' a datetime. Retorna None si el formato es inválido."""
    if not value:
        return None
    try:
        dt = datetime.strptime(str(value)[:10], "%Y-%m-%d")
        return dt.replace(hour=23, minute=59, second=59) if end_of_day else dt
    except ValueError:
        logger.warning("Fecha inválida ignorada: %r", value)
        return None


# ---------------------------------------------------------------------------
# 3. Paginación genérica
# ---------------------------------------------------------------------------

def paginate(query, page: int = 1, per_page: int = 10) -> dict:
    """
    Pagina cualquier SQLAlchemy query.

    Returns:
        {'data': [...], 'total': int, 'page': int, 'per_page': int, 'pages': int}
    """
    page = max(1, int(page))
    per_page = max(1, min(int(per_page), MAX_PER_PAGE))
    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()
    return {
        "data": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": max(1, -(-total // per_page)),  # ceil
    }


# ---------------------------------------------------------------------------
# 4. Distribuciones estadísticas en SQL (sin loops Python)
# ---------------------------------------------------------------------------

def distribuciones_sql(
    db: Session,
    Paciente,
    *,
    fecha_inicio=None,
    fecha_fin=None,
    genero=None,
    estrato=None,
    profesion=None,
) -> dict:
    """
    Calcula distribuciones demográficas con agregación SQL pura.
    Evita cargar todos los registros en Python.
    """

    def base_q():
        q = db.query(Paciente)
        return filter_pacientes(
            q, Paciente,
            genero=genero, estrato=estrato, profesion=profesion,
            fecha_inicio=fecha_inicio, fecha_fin=fecha_fin,
        )

    def agg(field, label="valor"):
        return (
            base_q()
            .with_entities(field.label(label), func.count(Paciente.id).label("n"))
            .group_by(field)
            .all()
        )

    age_case = case(
        (Paciente.edad < 18,  "Menor de 18"),
        (Paciente.edad <= 25, "18-25"),
        (Paciente.edad <= 35, "26-35"),
        (Paciente.edad <= 50, "36-50"),
        (Paciente.edad <= 64, "51-64"),
        else_="65+",
    )
    edad_rows = (
        base_q()
        .with_entities(age_case.label("rango"), func.count(Paciente.id).label("n"))
        .group_by(age_case)
        .all()
    )
    dia_rows = (
        base_q()
        .with_entities(
            func.date(Paciente.fecha_registro).label("dia"),
            func.count(Paciente.id).label("n"),
        )
        .group_by(func.date(Paciente.fecha_registro))
        .order_by(func.date(Paciente.fecha_registro))
        .all()
    )

    def to_dict(rows, key="valor"):
        return {str(getattr(r, key) or "No especificado"): r.n for r in rows}

    return {
        "genero":    to_dict(agg(Paciente.genero)),
        "estrato":   to_dict(agg(Paciente.estrato)),
        "profesion": to_dict(agg(Paciente.profesion)),
        "edad":      {str(r.rango): r.n for r in edad_rows},
        "por_dia":   [{"date": str(r.dia), "count": r.n} for r in dia_rows],
    }


# ---------------------------------------------------------------------------
# 5. JOIN eficiente Cita + Paciente (sin N+1)
# ---------------------------------------------------------------------------

def citas_con_paciente(
    db: Session,
    Cita,
    Paciente,
    *,
    estados=None,
    limit=None,
):
    """
    JOIN Cita–Paciente en una sola query. Evita el N+1 de hacer
    db.get(Paciente, cita.paciente_id) por cada cita.
    """
    q = (
        db.query(Cita, Paciente)
        .join(Paciente, Cita.paciente_id == Paciente.id)
    )
    if estados:
        q = q.filter(Cita.estado.in_(estados))
    q = q.order_by(Cita.fecha_cita.asc())
    if limit:
        q = q.limit(limit)
    return q.all()


# ---------------------------------------------------------------------------
# 6. Validación centralizada de filtros
# ---------------------------------------------------------------------------

def validate_filters(data: dict) -> tuple[dict, list[str]]:
    """
    Valida y sanitiza un dict de filtros de pacientes.

    Returns:
        (filtros_limpios, lista_de_errores)
    """
    clean: dict[str, Any] = {}
    errors: list[str] = []

    if genero := data.get("genero"):
        if genero not in GENEROS_VALIDOS:
            errors.append(f"genero inválido: {genero!r}")
        else:
            clean["genero"] = genero

    for campo in ("estrato", "profesion", "facultad"):
        if v := data.get(campo):
            if not isinstance(v, str) or len(v) > 100:
                errors.append(f"{campo} inválido")
            else:
                clean[campo] = v.strip()

    for campo in ("edad_min", "edad_max"):
        if v := data.get(campo):
            try:
                clean[campo] = int(v)
            except (ValueError, TypeError):
                errors.append(f"{campo} debe ser un número entero")

    for campo in ("fecha_inicio", "fecha_fin"):
        if v := data.get(campo):
            if _parse_date(v) is None:
                errors.append(f"{campo} formato inválido (usar YYYY-MM-DD)")
            else:
                clean[campo] = str(v)[:10]

    if body_name := data.get("nombre_reporte"):
        clean["nombre_reporte"] = str(body_name)[:255]

    return clean, errors
