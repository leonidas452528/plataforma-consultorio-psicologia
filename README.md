# Plataforma web para consulta psicológica

Sitio y sistema de gestión para el consultorio de una psicóloga: página pública, registro de pacientes, **agendamiento de citas con pago en línea**, chatbot de orientación y panel de administración.

![Inicio](docs/capturas/inicio.png)

## Funciones
- **Sitio público** (React): presentación, actividades de bienestar y contacto.
- **Agendamiento** con disponibilidad real en **Google Calendar**, protegido con **hCaptcha**.
- **Pagos en línea con ePayco** (modo de prueba documentado en [TESTING_PAGOS.md](TESTING_PAGOS.md)).
- **Chatbot de orientación** con Gemini API y respuestas de respaldo si no hay conexión.
- **Panel de administración** con JWT: pacientes, citas, estadísticas, reportes, bandeja de Gmail y panel de WhatsApp.
- Auditoría y registros de seguridad ([SECURITY_AUDIT.md](SECURITY_AUDIT.md)).

## Arquitectura
```
src/                 React 18 + Vite + Tailwind + Radix UI (SPA)
backend/app/
  main.py            FastAPI (30 endpoints, documentación en /docs)
  routers/           auth, pacientes, citas, pagos, dashboard, chatbot
  services/          google_calendar, epayco, captcha, chatbot (Gemini), auth
  models/ schemas/   SQLAlchemy 2 + Pydantic
  db/                motor y sesiones (MySQL; SQLite para pruebas)
database/doctora_db.sql   esquema MySQL
```

## Cómo correrlo
```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # completa al menos DB_* y JWT_SECRET_KEY
mysql -u root < ../database/doctora_db.sql
ADMIN_PASSWORD='una-clave-segura' python init_admin.py
uvicorn app.main:app --reload   # http://127.0.0.1:8000/docs
pytest -q                       # prueba de login

# Frontend
cd ..
npm install
npm run dev                     # http://localhost:5173
```
Para exponer la demo con ngrok: [NGROK_SETUP.md](NGROK_SETUP.md).

## Tecnologías
React 18, Vite, Tailwind CSS, Radix UI, framer-motion · Python, FastAPI, SQLAlchemy 2, Pydantic, JWT · MySQL · Google Calendar API, Gmail API, Gemini API, ePayco, hCaptcha · pytest.

## Mi rol
Desarrollo completo para un cliente real: frontend, migración del backend de Flask a FastAPI, integraciones de pago y de calendario, seguridad y despliegue.
