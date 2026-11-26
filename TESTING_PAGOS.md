# Pruebas de Pago ePayco — Modo Desarrollo

## Flujo completo de prueba

### Paso 1 — Iniciar el pago
1. Abre la app en `http://localhost:5173`
2. Completa el formulario de registro
3. Selecciona una fecha y horario en el modal de citas
4. Haz clic en **"Pagar y Agendar"**
5. Se abre la pasarela de ePayco — **anota el `cita_id`** que aparece en los logs del servidor o usa el interceptor del Paso 1b

### Paso 1b — Obtener el cita_id automáticamente (opcional)
Pega esto en la consola del navegador **antes** de hacer clic en "Pagar":
```javascript
const _f = window.fetch;
window.fetch = async (...a) => {
  const r = await _f(...a);
  if (a[0]?.includes?.('pagos/crear')) r.clone().json().then(d => console.log('✅ cita_id:', d.cita_id));
  return r;
};
```

---

### Paso 2 — Simular resultado del pago

Una vez abierta la pasarela de ePayco, **abre una nueva pestaña** con tu app (`http://localhost:5173`), abre la consola (F12) y ejecuta uno de estos comandos reemplazando `9` con tu `cita_id` real:

#### Aprobar el pago
```javascript
await fetch('http://127.0.0.1:5000/api/pagos/test-confirmar/9?aprobado=true', {method:'POST'}).then(r=>r.json()).then(console.log)
```

#### Rechazar el pago
```javascript
await fetch('http://127.0.0.1:5000/api/pagos/test-confirmar/9?aprobado=false', {method:'POST'}).then(r=>r.json()).then(console.log)
```

**Respuesta esperada (aprobado):**
```json
{ "success": true, "cita_id": 9, "estado_pago": "aprobado" }
```

El modal de la app detecta el cambio en segundos y muestra la pantalla de éxito con la cita confirmada.

---

### Paso 3 — Verificar en Google Calendar
Si el pago fue aprobado, el evento debe aparecer automáticamente en el Google Calendar configurado (`GOOGLE_CALENDAR_ID` en el `.env` del backend).

---

## Tarjetas de prueba oficiales de ePayco

> Estas tarjetas solo funcionan con `EPAYCO_TEST=true`

| Resultado | Red | Número | CVV | Vencimiento |
|-----------|-----|--------|-----|-------------|
| ✅ Aprobado | Visa | `4575623182290326` | `123` | Cualquier fecha futura |
| ✅ Aprobado | Mastercard | `5170394490379427` | `123` | Cualquier fecha futura |
| ✅ Aprobado | Amex | `373118856457642` | `1234` | Cualquier fecha futura |
| ❌ Rechazado | Visa | `4111111111111111` | `123` | Cualquier fecha futura |

**Datos adicionales del formulario de ePayco:**
- Nombre: cualquier nombre
- Cuotas: 1
- Email: cualquier email válido

---

## Notas importantes

- El endpoint `POST /api/pagos/test-confirmar/{cita_id}` **solo existe en desarrollo** (`APP_ENV != production`). En producción no aparece.
- El comando debe ejecutarse desde `localhost:5173`, **no** desde la página de ePayco, para evitar errores de CORS.
- Para producción, ePayco llama automáticamente al webhook `/api/pagos/confirmacion` — no se necesita este paso manual.
- Para que el webhook funcione en desarrollo se necesita exponer el backend con ngrok: `ngrok http 5000` y actualizar `VITE_API_URL` en el `.env` del frontend.
