"""
app/routers/pagos.py
---------------------
Endpoints del flujo de pagos ePayco.

Rutas:
  POST /api/pagos/crear              — crea cita pendiente y retorna datos de checkout
  POST /api/pagos/confirmacion       — webhook ePayco (verifica firma + actualiza BD)
  GET  /api/pagos/respuesta          — redirect post-pago del navegador → frontend
  GET  /api/pagos/estado/{cita_id}   — polling del frontend para conocer el estado
  GET  /api/pagos/citas              — lista admin de citas con pago (JWT + rate limit)
"""

from __future__ import annotations

import logging
from datetime import datetime
from math import ceil
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.dependencies import get_calendar, get_current_admin, get_db
from app.models.admin import AdminUsuario
from app.models.cita import Cita
from app.models.paciente import Paciente
from app.services.captcha import verify_captcha
from app.services.epayco import (
    crear_checkout_payload,
    expirar_citas_pendientes,
    procesar_confirmacion,
    verify_payment_rest,
    verify_webhook_signature,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/pagos", tags=["Pagos"])

_ESTADOS_VALIDOS = {"aprobado", "pendiente", "rechazado", "fallido", "expirado"}


# ---------------------------------------------------------------------------
# POST /api/pagos/crear
# ---------------------------------------------------------------------------

@router.post("/crear")
async def crear_pago(
    request: Request,
    body: dict,
    db: Session = Depends(get_db),
) -> dict:
    """
    Crea una Cita con estado_pago='pendiente' y retorna datos para
    el modal ePayco Checkout JS en el frontend.
    """
    # Verificar CAPTCHA
    if not await verify_captcha(body.get("captcha_token")):
        logger.warning("CAPTCHA fallido en /pagos/crear desde %s", request.client.host)
        raise HTTPException(status_code=400, detail="Verificación CAPTCHA requerida")

    email = body.get("email")
    nombre = body.get("nombreCompleto")
    if not email or not nombre:
        raise HTTPException(status_code=400, detail="Nombre y email requeridos")

    date_str = body.get("date")
    slot = body.get("slot")
    if not date_str or not slot:
        raise HTTPException(status_code=400, detail="Fecha y horario requeridos")

    try:
        # Expirar citas viejas
        expirar_citas_pendientes(db)

        # Buscar paciente o crear uno mínimo
        paciente = (
            db.query(Paciente)
            .filter_by(email=email)
            .order_by(Paciente.id.desc())
            .first()
        )
        if not paciente:
            paciente = Paciente(
                nombreCompleto=nombre,
                email=email,
                telefono=body.get("telefono"),
                edad=int(body["edad"]) if body.get("edad") else None,
                genero=body.get("genero"),
                estrato=body.get("estrato"),
                profesion=body.get("profesion"),
                motivoConsulta=body.get("motivoConsulta"),
            )
            db.add(paciente)
            db.flush()

        # Parsear fecha/hora
        day = datetime.strptime(date_str, "%Y-%m-%d")
        hour, minute = map(int, slot.split(":"))
        fecha_cita = day.replace(hour=hour, minute=minute)

        cita = Cita(
            paciente_id=paciente.id,
            fecha_cita=fecha_cita,
            estado="pendiente",
            estado_pago="pendiente",
            monto=settings.CONSULTA_PRECIO,
            calendar_destino=body.get("calendar_id") or None,
        )
        db.add(cita)
        db.commit()
        db.refresh(cita)
        db.refresh(paciente)

        logger.info("Cita pendiente creada ID=%d para %s", cita.id, email)

        # Construir URLs de callback
        base = str(request.base_url).rstrip("/")
        confirmation_url = f"{base}/api/pagos/confirmacion"
        response_url = f"{settings.FRONTEND_URL}/actividad"

        checkout = crear_checkout_payload(
            cita_id=cita.id,
            paciente=paciente,
            confirmation_url=confirmation_url,
            response_url=response_url,
        )

        return {
            "success": True,
            "cita_id": cita.id,
            "monto": settings.CONSULTA_PRECIO,
            "descripcion": "Consulta Psicología - Dra. Sandra Torres",
            "moneda": "COP",
            "checkout": checkout,
        }
    except HTTPException:
        raise
    except Exception as exc:
        db.rollback()
        logger.error("Error creando pago: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Error interno") from exc


# ---------------------------------------------------------------------------
# POST /api/pagos/confirmacion  (webhook ePayco — form-encoded o JSON)
# ---------------------------------------------------------------------------

@router.post("/confirmacion")
@router.get("/confirmacion")
async def confirmacion_epayco(
    request: Request,
    db: Session = Depends(get_db),
) -> dict:
    """
    Webhook de ePayco. Acepta POST (form-encoded) o GET (query params).
    Verifica firma SHA-256 y actualiza la Cita + Google Calendar.
    """
    # Extraer datos del request (form, query o JSON)
    if request.method == "POST":
        try:
            form = await request.form()
            data = dict(form)
        except Exception:
            data = {}
        if not data:
            data = await request.json() if await request.body() else {}
    else:
        data = dict(request.query_params)

    x_ref_payco = data.get("x_ref_payco", "")
    x_transaction_id = data.get("x_transaction_id", "")
    x_amount = data.get("x_amount", "0")
    x_currency_code = data.get("x_currency_code", "COP")
    x_response = data.get("x_response", "")
    x_signature = data.get("x_signature", "")
    x_id_invoice = data.get("x_id_invoice", "")
    x_franchise = data.get("x_franchise", "")

    if not x_ref_payco or not x_id_invoice:
        raise HTTPException(status_code=400, detail="Datos incompletos")

    # Verificar firma (solo si se envió signature)
    if x_signature:
        if not verify_webhook_signature(
            x_ref_payco, x_transaction_id, x_amount, x_currency_code, x_signature
        ):
            raise HTTPException(status_code=403, detail="Firma inválida")

    # Verificar contra REST API de ePayco (source of truth)
    ep_data = await verify_payment_rest(x_ref_payco)
    if ep_data:
        x_response = ep_data.get("x_response", x_response)
        x_amount = str(ep_data.get("x_amount", x_amount))

    try:
        cita_id = int(x_id_invoice)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail="Invoice inválido")

    calendar_manager = get_calendar(request)

    try:
        result = await procesar_confirmacion(
            db=db,
            cita_id=cita_id,
            x_ref_payco=x_ref_payco,
            x_response=x_response,
            x_amount=x_amount,
            x_franchise=x_franchise,
            calendar_manager=calendar_manager,
        )
        return result
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Error procesando confirmación ePayco: %s", exc, exc_info=True)
        raise HTTPException(status_code=500, detail="Error interno") from exc


# ---------------------------------------------------------------------------
# POST /api/pagos/test-confirmar/{cita_id}  — SOLO DESARROLLO
# Simula la confirmación de ePayco sin necesidad de webhook externo
# ---------------------------------------------------------------------------

if not settings.is_production:
    @router.post("/test-confirmar/{cita_id}", include_in_schema=True)
    async def test_confirmar_pago(
        request: Request,
        cita_id: int,
        aprobado: bool = Query(True, description="True=aprobado, False=rechazado"),
        db: Session = Depends(get_db),
    ) -> dict:
        """
        [SOLO DESARROLLO] Simula el webhook de ePayco + crea evento en Google Calendar.

        Uso desde consola del navegador (en localhost:5173):
          Aprobar:   fetch('http://127.0.0.1:5000/api/pagos/test-confirmar/42?aprobado=true',{method:'POST'}).then(r=>r.json()).then(console.log)
          Rechazar:  fetch('http://127.0.0.1:5000/api/pagos/test-confirmar/42?aprobado=false',{method:'POST'}).then(r=>r.json()).then(console.log)
        """
        try:
            calendar_manager = get_calendar(request)
            result = await procesar_confirmacion(
                db=db,
                cita_id=cita_id,
                x_ref_payco=f"TEST-{cita_id}",
                x_response="Aceptada" if aprobado else "Rechazada",
                x_amount=str(settings.CONSULTA_PRECIO),
                x_franchise="CARD",
                calendar_manager=calendar_manager,
            )
            logger.info("TEST: cita %d → %s", cita_id, result["estado_pago"])
            return result
        except ValueError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc


# ---------------------------------------------------------------------------
# GET /api/pagos/respuesta  — redirect post-pago del navegador
# ---------------------------------------------------------------------------

@router.get("/respuesta", response_class=HTMLResponse)
async def respuesta_epayco(
    ref_payco: str = Query(""),
    x_id_invoice: str = Query(""),
) -> HTMLResponse:
    """
    ePayco redirige el navegador aquí tras el pago.
    Redirigimos al frontend para que el polling resuelva el estado.
    """
    redirect_url = (
        f"{settings.FRONTEND_URL}/actividad"
        f"?pago_ref={ref_payco}&cita_id={x_id_invoice}"
    )
    html = f"""<!DOCTYPE html><html><head><meta charset="utf-8">
<meta http-equiv="refresh" content="2;url={redirect_url}">
<title>Procesando pago...</title>
<style>
  body{{font-family:sans-serif;display:flex;align-items:center;justify-content:center;
        height:100vh;margin:0;background:#f0fdf4}}
  .box{{text-align:center;padding:2rem;border-radius:1rem;background:white;
         box-shadow:0 4px 20px rgba(0,0,0,.1)}}
</style></head>
<body><div class="box">
  <h2>Procesando tu pago...</h2>
  <p>Serás redirigido en unos segundos.</p>
  <a href="{settings.FRONTEND_URL}/actividad">Volver al sitio</a>
</div></body></html>"""
    return HTMLResponse(content=html)


# ---------------------------------------------------------------------------
# GET /api/pagos/estado/{cita_id}  — polling del frontend
# ---------------------------------------------------------------------------

@router.get("/estado/{cita_id}")
async def estado_pago(
    cita_id: int,
    db: Session = Depends(get_db),
) -> dict:
    """Estado actual del pago — el frontend hace polling cada 3 s."""
    cita = db.get(Cita, cita_id)
    if not cita:
        raise HTTPException(status_code=404, detail="Cita no encontrada")
    return {
        "cita_id": cita.id,
        "estado_pago": cita.estado_pago,
        "estado": cita.estado,
        "monto": cita.monto,
        "metodo_pago": cita.metodo_pago,
        "fecha_cita": cita.fecha_cita.isoformat() if cita.fecha_cita else None,
    }


# ---------------------------------------------------------------------------
# GET /api/pagos/citas  — lista admin (JWT + rate limit)
# ---------------------------------------------------------------------------

@router.get("/citas")
async def listar_citas_pago(
    request: Request,
    response: Response,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=50),
    estado_pago: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    admin: AdminUsuario = Depends(get_current_admin),
) -> dict:
    """
    Panel admin: lista citas con datos de paciente y estado de pago.
    Requiere JWT. Nunca cacheable (Cache-Control: no-store).
    """
    if estado_pago and estado_pago not in _ESTADOS_VALIDOS:
        raise HTTPException(status_code=400, detail="Estado de pago inválido")

    q = (
        db.query(Cita, Paciente)
        .join(Paciente, Cita.paciente_id == Paciente.id)
    )
    if estado_pago:
        q = q.filter(Cita.estado_pago == estado_pago)
    q = q.order_by(Cita.fecha_creacion.desc())

    total = q.count()
    items = q.offset((page - 1) * per_page).limit(per_page).all()

    result = [
        {
            "cita_id": cita.id,
            "fecha_cita": cita.fecha_cita.isoformat() if cita.fecha_cita else None,
            "fecha_creacion": cita.fecha_creacion.isoformat(),
            "estado": cita.estado,
            "estado_pago": cita.estado_pago,
            "monto": cita.monto,
            "epayco_ref": cita.epayco_ref,
            "metodo_pago": cita.metodo_pago,
            "paciente": {
                "id": paciente.id,
                "nombreCompleto": paciente.nombreCompleto,
                "email": paciente.email,
                "telefono": paciente.telefono,
            },
        }
        for cita, paciente in items
    ]

    # Datos sensibles — nunca cachear
    response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
    response.headers["Pragma"] = "no-cache"

    return {
        "success": True,
        "data": result,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": ceil(total / per_page) if per_page else 1,
    }
