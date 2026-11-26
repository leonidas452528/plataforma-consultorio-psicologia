"""
app/models/__init__.py
Re-exporta todos los modelos para imports limpios y descubrimiento de Alembic.
Orden: tablas padre antes que hijas (AdminUsuario, Paciente → Cita, Reporte, Audit).
"""

from app.models.admin import AdminUsuario
from app.models.paciente import Paciente
from app.models.cita import Cita
from app.models.visita import Visita
from app.models.reporte import ReporteGenerado
from app.models.audit import AuditLog, SystemLog

__all__ = [
    "AdminUsuario", "Paciente", "Cita",
    "Visita", "ReporteGenerado", "AuditLog", "SystemLog",
]
