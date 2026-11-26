"""
app/models/paciente.py
----------------------
Modelo ORM para la tabla `pacientes`.
Traducido de Flask-SQLAlchemy a SQLAlchemy 2.0 puro con Mapped + mapped_column.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import DateTime, Index, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.cita import Cita


class Paciente(Base):
    __tablename__ = "pacientes"

    # ------------------------------------------------------------------
    # Columnas — idénticas a la BD existente (no se toca el schema)
    # ------------------------------------------------------------------
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    nombreCompleto: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    telefono: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    edad: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    genero: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    estrato: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    profesion: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Solo cuando profesion == 'estudiante'
    facultad: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    semestre: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    motivoConsulta: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    fecha_registro: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Índices (replican los definidos en doctora_db.sql)
    # ------------------------------------------------------------------
    __table_args__ = (
        Index("idx_email", "email"),
        Index("idx_fecha_registro", "fecha_registro"),
        Index("idx_genero", "genero"),
        Index("idx_estrato", "estrato"),
        Index("idx_profesion", "profesion"),
        Index("idx_genero_estrato", "genero", "estrato"),
        Index("idx_profesion_fecha", "profesion", "fecha_registro"),
    )

    # ------------------------------------------------------------------
    # Relaciones
    # ------------------------------------------------------------------
    citas: Mapped[List["Cita"]] = relationship(
        "Cita",
        back_populates="paciente",
        cascade="all, delete-orphan",
        lazy="select",
    )

    # ------------------------------------------------------------------
    # Utilidades
    # ------------------------------------------------------------------
    def __repr__(self) -> str:
        return f"<Paciente id={self.id} email={self.email!r}>"
