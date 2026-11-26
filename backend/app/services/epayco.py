"""
app/services/epayco.py
----------------------
Lógica de negocio para el flujo de pagos con ePayco.

Responsabilidades:
  1. Construir el payload de checkout para el frontend (crear_checkout_payload)
  2. Verificar la firma SHA-256 del webhook (verify_webhook_signature)
  3. Verificar el estado del pago contra la REST API de ePayco (verify_payment_rest)
  4. Procesar la confirmación: actualizar Cita + agendar en Google Calendar (procesar_confirmacion)
  5. Expirar citas pendientes antiguas (expirar_citas_pendientes)

Diagrama de flujo:
    Frontend → POST /api/pagos/crear → crear_checkout_payload()
    ePayco   → POST /api/pagos/confirmacion (webhook) → verify_webhook_signature()
                                                       → verify_payment_rest()
                                                       → procesar_confirmacion()
    Frontend → GET /api/pagos/estado/{cita_id}  (polling)
"""

from __future__ import annotations

import hashlib
import logging
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.cita import Cita
from app.models.paciente import Paciente

logger = logging.getLogger(__name__)

EPAYCO_VALIDATION_URL = "https://secure.epayco.co/validation/v1/reference/{ref}"


# ---------------------------------------------------------------------------
# 1. Construir payload de checkout
# ---------------------------------------------------------------------------

def crear_checkout_payload(
    cita_id: int,
    paciente: Paciente,
    *,
    confirmation_url: str,
    response_url: str,
) -> dict[str, Any]:
    """
    Devuelve el dict que el frontend pasa a ePayco.checkout para abrir el modal.

    Args:
        cita_id: ID de la cita (usado como 'invoice').
        paciente: Objeto Paciente (nombre, email, teléfono).
        confirmation_url: URL del webhook (backend público).
        response_url: URL de retorno post-pago (frontend).

    Returns:
        Dict con todos los campos requeridos por ePayco Checkout JS.
    """
    return {
        "public_key": settings.EPAYCO_PUBLIC_KEY,
        "amount": settings.CONSULTA_PRECIO,
        "tax": 0,
        "tax_base": settings.CONSULTA_PRECIO,
        "currency": "COP",
        "country": "CO",
        "description": "Consulta Psicología - Dra. Sandra Torres",
        "invoice": str(cita_id),
        "name": paciente.nombreCompleto,
        "email": paciente.email,
        "cell_phone": paciente.telefono or "",
        "test": settings.EPAYCO_TEST,
        "response": response_url,
        "confirmation": confirmation_url,
        "method_enabled": ["CARD", "PSE", "EFECTY"],
    }


# ---------------------------------------------------------------------------
# 2. Verificar firma SHA-256 del webhook
# ---------------------------------------------------------------------------

def verify_webhook_signature(
    x_ref_payco: str,
    x_transaction_id: str,
    x_amount: str,
    x_currency_code: str,
    x_signature: str,
) -> bool:
    """
    Verifica la firma HMAC-SHA256 que ePayco envía en el webhook.

    Cadena firmada: p_cust_id_cliente^p_key^x_ref_payco^x_transaction_id^x_amount^x_currency_code

    Returns:
        True si la firma coincide, False si no.
    """
    sig_string = (
        f"{settings.EPAYCO_P_CUST_ID}"
        f"^{settings.EPAYCO_P_KEY}"
        f"^{x_ref_payco}"
        f"^{x_transaction_id}"
        f"^{x_amount}"
        f"^{x_currency_code}"
    )
    expected = hashlib.sha256(sig_string.encode("utf-8")).hexdigest()
    match = expected == x_signature
    if not match:
        logger.warning(
            "Firma ePayco inválida para ref=%s. Recibida=%s Esperada=%s",
            x_ref_payco,
            x_signature,
            expected,
        )
    return match


# ---------------------------------------------------------------------------
# 3. Verificar contra REST API de ePayco
# ---------------------------------------------------------------------------

async def verify_payment_rest(x_ref_payco: str) -> dict[str, Any]:
    """
    Consulta el estado del pago contra la API REST de ePayco.

    Returns:
        El dict 'data' de la respuesta ePayco, o {} si falla.
    """
    url = EPAYCO_VALIDATION_URL.format(ref=x_ref_payco)
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                return resp.json().get("data", {})
    except Exception as exc:
        logger.warning("No se pudo verificar con API ePayco: %s", exc)
    return {}


# ---------------------------------------------------------------------------
# 4. Procesar confirmación del webhook
# ---------------------------------------------------------------------------

async def procesar_confirmacion(
    db: Session,
    cita_id: int,
    x_ref_payco: str,
    x_response: str,
    x_amount: str,
    x_franchise: str,
    calendar_manager: Any | None = None,
) -> dict[str, Any]:
    """
    Actualiza el estado de la Cita según la respuesta de ePayco.

    Si el pago es aprobado y el monto es correcto, agenda la cita en
    Google Calendar y marca estado='confirmada'.

    Args:
        db: Sesión SQLAlchemy.
        cita_id: ID de la cita (x_id_invoice del webhook).
        x_ref_payco: Referencia de pago ePayco.
        x_response: Respuesta de ePayco ('Aceptada', 'Rechazada', etc.).
        x_amount: Monto recibido como string.
        x_franchise: Franquicia / método de pago.
        calendar_manager: Instancia de GoogleCalendarManager (opcional).

    Returns:
        Dict con {'success': bool, 'estado_pago': str, 'message': str}.

    Raises:
        ValueError: Si cita_id no existe.
    """
    cita: Cita | None = db.get(Cita, cita_id)
    if not cita:
        raise ValueError(f"Cita {cita_id} no encontrada")

    # Idempotencia: no reprocesar pagos ya aprobados
    if cita.estado_pago == "aprobado":
        return {"success": True, "estado_pago": "aprobado", "message": "Ya procesada"}

    cita.epayco_ref = x_ref_payco
    cita.metodo_pago = x_franchise

    # Verificar monto
    try:
        monto_recibido = int(float(x_amount))
    except (ValueError, TypeError):
        monto_recibido = 0

    pago_aprobado = (
        x_response in ("Aceptada", "1")
        and monto_recibido >= (cita.monto or 0)
    )

    if pago_aprobado:
        cita.estado_pago = "aprobado"
        cita.estado = "confirmada"

        # Agendar en Google Calendar
        paciente: Paciente | None = db.get(Paciente, cita.paciente_id)
        if calendar_manager and paciente and cita.fecha_cita:
            try:
                end_dt = cita.fecha_cita + timedelta(hours=1)
                calendar_id = cita.calendar_destino or settings.GOOGLE_CALENDAR_ID or "primary"
                event = calendar_manager.create_event(
                    summary=f"Cita con {paciente.nombreCompleto}",
                    start_time=cita.fecha_cita.isoformat(),
                    end_time=end_dt.isoformat(),
                    timezone="America/Bogota",
                    attendees=[paciente.email],
                    description=(
                        f"Motivo: {paciente.motivoConsulta or 'No especificado'}\n"
                        f"Pago: ${cita.monto:,} COP - Ref: {x_ref_payco}"
                    ),
                    calendar_id=calendar_id,
                )
                if event:
                    cita.google_event_id = event.get("id")
            except Exception as exc:
                logger.error("Error creando evento en Calendar: %s", exc)
    else:
        cita.estado_pago = "rechazado"
        cita.estado = "cancelada"
        logger.info(
            "Pago rechazado cita_id=%s respuesta=%s monto=%s",
            cita_id,
            x_response,
            x_amount,
        )

    db.commit()
    return {
        "success": pago_aprobado,
        "estado_pago": cita.estado_pago,
        "message": "Pago procesado",
    }


# ---------------------------------------------------------------------------
# 5. Expirar citas pendientes antiguas
# ---------------------------------------------------------------------------

def expirar_citas_pendientes(db: Session, *, max_minutos: int = 30) -> int:
    """
    Marca como 'expirado'/'cancelada' las citas pendientes de pago
    que llevan más de `max_minutos` sin confirmación.

    Returns:
        Número de citas expiradas.
    """
    limite = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=max_minutos)
    n = (
        db.query(Cita)
        .filter(
            Cita.estado_pago == "pendiente",
            Cita.fecha_creacion < limite,
        )
        .update({"estado_pago": "expirado", "estado": "cancelada"})
    )
    if n:
        db.commit()
        logger.info("Citas expiradas: %d", n)
    return n
