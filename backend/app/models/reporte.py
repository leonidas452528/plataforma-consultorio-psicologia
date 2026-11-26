"""
app/models/reporte.py
---------------------
Modelo ORM para la tabla `reportes_generados`.
"""

from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from sqlalchemy import DateTime, ForeignKey, Index, Integer, JSON, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ReporteGenerado(Base):
    __tablename__ = "reportes_generados"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    admin_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("admin_usuarios.id", ondelete="CASCADE"),
        nullable=True,
    )
    nombre_reporte: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    filtros: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON, nullable=True, comment='{"genero":"mujer","estrato":"2",...}'
    )
    resultado: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(
        JSON, nullable=True, comment="Array de pacientes que coincidieron"
    )
    formato: Mapped[str] = mapped_column(String(50), nullable=False, default="json")
    fecha_generacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow, server_default=func.now()
    )

    __table_args__ = (
        Index("idx_admin_id", "admin_id"),
        Index("idx_fecha_generacion", "fecha_generacion"),
    )

    def __repr__(self) -> str:
        return f"<ReporteGenerado id={self.id} admin_id={self.admin_id}>"
