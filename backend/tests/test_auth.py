"""Prueba mínima de la API: login correcto e incorrecto contra una SQLite temporal.

    cd backend && pytest -q
"""
import os
import tempfile

os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(tempfile.mkdtemp(), "test.db")

from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, SessionLocal, engine  # noqa: E402
import app.models  # noqa: E402,F401
from app.models.admin import AdminUsuario  # noqa: E402
from app.main import app  # noqa: E402


def test_login():
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        a = AdminUsuario(usuario="admin", activo=True)
        a.set_password("clave-de-prueba")
        db.add(a)
        db.commit()
    c = TestClient(app)
    ok = c.post("/api/auth/login", json={"usuario": "admin", "password": "clave-de-prueba"})
    assert ok.status_code == 200 and ok.json()["access_token"]
    assert c.post("/api/auth/login", json={"usuario": "admin", "password": "mala"}).status_code == 401
