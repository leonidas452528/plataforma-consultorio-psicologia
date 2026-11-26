"""
app/models/visita.py
--------------------
Modelo ORM para la tabla `visitas`.
Registra cada visita al sitio web para analytics del dashboard.
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Visita(Base):
    __tablename__ = "visitas"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ip_address: Mapped[Optional[str]] = mapped_column(
        String(45), nullable=True, comment="IPv4 o IPv6"
    )
    pagina: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, comment="Ruta visitada: '/', '/acerca-de', etc."
    )
    navegador: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    dispositivo: Mapped[Optional[str]] = mapped_column(
        String(50), nullable=True, comment="mobile | desktop | tablet"
    )
    sesion_id: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, comment="UUID de sesión"
    )
    fecha_visita: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow, server_default=func.now()
    )

    __table_args__ = (
        Index("idx_fecha_visita", "fecha_visita"),
        Index("idx_pagina", "pagina"),
        Index("idx_sesion_id", "sesion_id"),
    )

    def __repr__(self) -> str:
        return f"<Visita id={self.id} pagina={self.pagina!r}>"
