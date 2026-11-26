"""
app/models/cita.py
------------------
Modelo ORM para la tabla `citas`.
Incluye las columnas de pago ePayco agregadas en la migración Sección 7.
"""

from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.paciente import Paciente


class Cita(Base):
    __tablename__ = "citas"

    # ------------------------------------------------------------------
    # Columnas base
    # ------------------------------------------------------------------
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)

    paciente_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("pacientes.id", ondelete="CASCADE", onupdate="CASCADE"),
        nullable=False,
    )
    fecha_cita: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    estado: Mapped[str] = mapped_column(
        String(50), nullable=False, default="pendiente"
    )
    google_event_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # ------------------------------------------------------------------
    # Columnas ePayco (migración Sección 7 de doctora_db.sql)
    # ------------------------------------------------------------------
    monto: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True, comment="Monto en COP"
    )
    epayco_ref: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, comment="Referencia de transacción ePayco"
    )
    metodo_pago: Mapped[Optional[str]] = mapped_column(
        String(100), nullable=True, comment="tarjeta, PSE, Nequi, etc."
    )
    estado_pago: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="pendiente",
        comment="pendiente | aprobado | rechazado | fallido | expirado",
    )
    calendar_destino: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, comment="Google Calendar ID seleccionado por el admin"
    )

    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow, server_default=func.now()
    )

    # ------------------------------------------------------------------
    # Índices
    # ------------------------------------------------------------------
    __table_args__ = (
        Index("idx_paciente_id", "paciente_id"),
        Index("idx_estado", "estado"),
        Index("idx_fecha_cita", "fecha_cita"),
        Index("idx_citas_fecha_estado", "fecha_cita", "estado"),
        Index("idx_citas_estado_pago", "estado_pago"),
    )

    # ------------------------------------------------------------------
    # Relaciones
    # ------------------------------------------------------------------
    paciente: Mapped["Paciente"] = relationship(
        "Paciente",
        back_populates="citas",
        lazy="select",
    )

    def __repr__(self) -> str:
        return (
            f"<Cita id={self.id} paciente_id={self.paciente_id} "
            f"estado={self.estado!r} estado_pago={self.estado_pago!r}>"
        )
