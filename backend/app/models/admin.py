"""
app/models/admin.py
-------------------
Modelo ORM para la tabla `admin_usuarios`.

Regla de compatibilidad: los métodos set_password / check_password usan
werkzeug.security para que los hashes pbkdf2:sha256 existentes en MySQL
sigan funcionando sin ninguna migración de datos.
"""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, Integer, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.core.security import hash_password, verify_password


class AdminUsuario(Base):
    __tablename__ = "admin_usuarios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    usuario: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    activo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=datetime.utcnow, server_default=func.now()
    )
    ultimo_login: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    __table_args__ = (
        UniqueConstraint("usuario", name="uq_usuario"),
    )

    # ------------------------------------------------------------------
    # Métodos de contraseña — werkzeug (compatibilidad con BD existente)
    # ------------------------------------------------------------------
    def set_password(self, plain: str) -> None:
        """Hashea y guarda la contraseña usando pbkdf2:sha256."""
        self.password_hash = hash_password(plain)

    def check_password(self, plain: str) -> bool:
        """Verifica la contraseña contra el hash almacenado."""
        return verify_password(plain, self.password_hash)

    def __repr__(self) -> str:
        return f"<AdminUsuario id={self.id} usuario={self.usuario!r} activo={self.activo}>"
