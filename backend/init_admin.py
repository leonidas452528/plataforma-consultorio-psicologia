"""Crea las tablas (si faltan) y el usuario administrador.

Uso:
    ADMIN_USER=admin ADMIN_PASSWORD='una-clave-segura' python init_admin.py
"""
import os
import sys

from dotenv import load_dotenv

load_dotenv()

from app.db import Base, SessionLocal, engine  # noqa: E402
import app.models  # noqa: E402,F401  (registra todos los modelos en Base)
from app.models.admin import AdminUsuario  # noqa: E402


def init_admin() -> None:
    usuario = os.getenv("ADMIN_USER", "admin")
    clave = os.getenv("ADMIN_PASSWORD")
    if not clave or len(clave) < 10:
        sys.exit("Define ADMIN_PASSWORD (mínimo 10 caracteres) en el entorno o en .env")

    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.query(AdminUsuario).filter_by(usuario=usuario).first():
            print(f"✓ El admin '{usuario}' ya existe")
            return
        admin = AdminUsuario(usuario=usuario, email=os.getenv("ADMIN_EMAIL"), activo=True)
        admin.set_password(clave)
        db.add(admin)
        db.commit()
        print(f"✓ Admin creado: {usuario}")


if __name__ == "__main__":
    init_admin()
