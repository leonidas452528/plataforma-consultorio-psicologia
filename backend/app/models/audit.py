"""
app/models/audit.py
-------------------
Modelos ORM para las tablas de auditoría y logs del sistema.

- AuditLog: historial de operaciones CRUD realizadas por admins.
- SystemLog: logs técnicos del servidor (errores, warnings, info).
"""

from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, Optional

from sqlalchemy import DateTime, ForeignKey, Index, Integer, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


# ---------------------------------------------------------------------------
# AuditLog
# ---------------------------------------------------------------------------
class AuditLog(Base):
    __tablename__ = "audit_log"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    admin_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("admin_usuarios.id", ondelete="SET NULL"),
        nullable=True,
        comment="NULL si lo genera el sistema automáticamente",
    )
    tabla_modificada: Mapped[str] = mapped_column(String(255), nullable=False)
    tipo_operacion: Mapped[str] = mapped_column(
        String(50), nullable=False, comment="CREATE | UPDATE | DELETE | READ"
    )
    registro_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    datos_antes: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON, nullable=True, comment="Estado del registro antes del cambio"
    )
    datos_despues: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON, nullable=True, comment="Estado del registro después del cambio"
    )
    razon: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    fecha_cambio: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow, server_default=func.now()
    )

    __table_args__ = (
        Index("idx_audit_admin_id", "admin_id"),
        Index("idx_audit_tabla", "tabla_modificada"),
        Index("idx_audit_fecha", "fecha_cambio"),
        Index("idx_audit_operacion", "tipo_operacion"),
    )

    def __repr__(self) -> str:
        return (
            f"<AuditLog id={self.id} op={self.tipo_operacion!r} "
            f"tabla={self.tabla_modificada!r}>"
        )


# ---------------------------------------------------------------------------
# SystemLog
# ---------------------------------------------------------------------------
class SystemLog(Base):
    __tablename__ = "system_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nivel_log: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default="INFO",
        comment="DEBUG | INFO | WARNING | ERROR | CRITICAL",
    )
    componente: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, comment="AUTH | CALENDAR | CHATBOT | PAGOS..."
    )
    mensaje: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    datos_adicionales: Mapped[Optional[Dict[str, Any]]] = mapped_column(
        JSON, nullable=True
    )
    usuario_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    user_agent: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    fecha_log: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow, server_default=func.now()
    )

    __table_args__ = (
        Index("idx_syslog_nivel", "nivel_log"),
        Index("idx_syslog_componente", "componente"),
        Index("idx_syslog_fecha", "fecha_log"),
    )

    def __repr__(self) -> str:
        return f"<SystemLog id={self.id} nivel={self.nivel_log!r} comp={self.componente!r}>"
