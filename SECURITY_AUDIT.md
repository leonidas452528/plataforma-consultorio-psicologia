# Informe de Auditoría de Ciberseguridad — Doctora

**Proyecto:** Plataforma web Dra. Sandra Torres  
**Fecha:** 2026-04-06  
**Auditor:** Claude Code (Anthropic)  
**Alcance:** Backend Flask (`app.py`, `security.py`, `query_helpers.py`) + Frontend React (componentes, configuración)

---

## Resumen Ejecutivo

El sistema tiene una base de seguridad sólida: usa ORM para evitar SQL injection, JWT para autenticación, rate limiting activo, headers de seguridad configurados y CORS restringido. Se identificaron **17 hallazgos** distribuidos en 4 niveles de severidad. Los hallazgos más críticos están relacionados con el almacenamiento de tokens en `localStorage` (expuesto a XSS) y la ausencia de Content-Security-Policy.

| Severidad | Cantidad | Estado |
|---|---|---|
| 🔴 Crítico | 2 | Mitigación documentada |
| 🟠 Alto | 4 | Mitigación documentada |
| 🟡 Medio | 6 | Correcciones aplicadas / pendientes menores |
| 🔵 Bajo / Info | 5 | Recomendaciones documentadas |

---

## Hallazgos Detallados

---

### 🔴 CRÍTICO-01 — Tokens JWT y Google en localStorage

**Componente:** `AdminLogin.jsx`, `CalendarSelector.jsx`, todos los componentes con `localStorage.getItem('admin_token')`  
**CWE:** CWE-922 (Insecure Storage of Sensitive Information)

**Descripción:**  
Los tokens JWT del admin y el access token de Google Calendar/Gmail se almacenan en `localStorage`. Cualquier script JavaScript ejecutado en la página (incluyendo ataques XSS) puede leer estos tokens con `localStorage.getItem(...)`.

**Impacto:**  
Un atacante que logre inyectar un script (XSS) obtiene acceso completo al panel de administración y a los datos de todos los pacientes.

**Mitigación recomendada:**

Opción A (sin cambio de arquitectura): Agregar una Content-Security-Policy estricta que bloquee scripts externos no autorizados (ver CRÍTICO-02). Esto reduce drásticamente la superficie de XSS.

Opción B (arquitectura ideal): Migrar a cookies `HttpOnly; Secure; SameSite=Strict`. El token nunca sería accesible desde JavaScript.

```python
# Backend: emitir token como cookie HttpOnly en lugar de body JSON
from flask import make_response

response = make_response(jsonify({'usuario': admin.usuario}))
response.set_cookie(
    'access_token',
    value=access_token,
    httponly=True,
    secure=True,          # solo HTTPS
    samesite='Strict',
    max_age=86400         # 24h
)
return response
```

```javascript
// Frontend: usar credentials: 'include' en todas las requests
fetch('/api/dashboard/estadisticas', {
  credentials: 'include'  // envía cookies automáticamente
})
```

**Riesgo residual si no se migra:** Mitigado en gran medida con CSP estricta (CRÍTICO-02) y el hecho de que DOMPurify ya está implementado para el contenido de Gmail.

---

### 🔴 CRÍTICO-02 — Ausencia de Content-Security-Policy (CSP)

**Componente:** `backend/app.py` → `set_security_headers()`  
**CWE:** CWE-1021 (Improper Restriction of Rendered UI Layers)

**Descripción:**  
No existe header `Content-Security-Policy`. Sin CSP, el navegador ejecutará cualquier script inline o de cualquier origen, facilitando ataques XSS.

**Impacto:**  
Permite la ejecución de scripts maliciosos inyectados vía XSS, lo que combinado con CRÍTICO-01 compromete completamente la sesión del admin.

**Corrección — agregar en `set_security_headers()`:**

```python
# En app.py, dentro de set_security_headers()
csp = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline' "                    # 'unsafe-inline' solo mientras se evalúa migración
    "https://accounts.google.com "
    "https://js.hcaptcha.com "
    "https://checkout.epayco.co "
    "https://apis.google.com; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' https://fonts.gstatic.com; "
    "img-src 'self' data: https:; "
    "connect-src 'self' "
    "https://accounts.google.com "
    "https://www.googleapis.com "
    "https://gmail.googleapis.com "
    "https://api.hcaptcha.com "
    "https://secure.epayco.co; "
    "frame-src https://hcaptcha.com https://*.hcaptcha.com "
    "https://accounts.google.com; "
    "object-src 'none';"
)
response.headers['Content-Security-Policy'] = csp
```

> **Nota:** `'unsafe-inline'` en `script-src` es necesario temporalmente mientras React genera scripts inline en el bundle. En producción con Vite, los scripts son archivos externos y se puede eliminar `'unsafe-inline'`.

---

### 🟠 ALTO-01 — Sin Subresource Integrity (SRI) en scripts externos

**Componente:** `index.html`  
**CWE:** CWE-494 (Download of Code Without Integrity Check)

**Descripción:**  
Los scripts de hCaptcha y ePayco se cargan desde CDN sin verificación de integridad. Si el CDN es comprometido, código malicioso puede ejecutarse en todos los usuarios.

```html
<!-- Actual — sin verificación -->
<script src="https://js.hcaptcha.com/1/api.js" async defer></script>
<script src="https://checkout.epayco.co/checkout.js"></script>
```

**Mitigación:**

```html
<!-- Con SRI (generar hash con: openssl dgst -sha384 -binary archivo.js | openssl base64 -A) -->
<script
  src="https://js.hcaptcha.com/1/api.js"
  integrity="sha384-HASH_AQUI"
  crossorigin="anonymous"
  async defer>
</script>
```

> **Limitación práctica:** Los CDNs de servicios dinámicos (hCaptcha, ePayco) actualizan sus scripts frecuentemente. Una alternativa es auto-alojar una copia fija del SDK y actualizarla manualmente en cada release.

---

### 🟠 ALTO-02 — JWT con expiración de 24 horas sin mecanismo de revocación

**Componente:** `backend/app.py` → `Config.JWT_ACCESS_TOKEN_EXPIRES`  
**CWE:** CWE-613 (Insufficient Session Expiration)

**Descripción:**  
Los JWT tienen vida de 24 horas. No existe blocklist ni mecanismo de logout real — el token robado sigue siendo válido hasta que expira.

**Impacto:**  
Si un token es comprometido (robo, XSS), el atacante tiene hasta 24 horas de acceso al panel de administración.

**Corrección:**

```python
# Reducir a 1-2 horas con refresh token
JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)
JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=7)
```

```python
# Blocklist en memoria (o Redis en producción)
from flask_jwt_extended import create_refresh_token

BLOCKLIST = set()

@jwt.token_in_blocklist_loader
def check_if_token_revoked(jwt_header, jwt_payload):
    return jwt_payload['jti'] in BLOCKLIST

@auth_bp.route('/logout', methods=['DELETE'])
@jwt_required()
def logout():
    jti = get_jwt()['jti']
    BLOCKLIST.add(jti)
    return jsonify({'message': 'Sesión cerrada'}), 200
```

---

### 🟠 ALTO-03 — Webhook ePayco sin restricción por IP

**Componente:** `backend/app.py` → `confirmacion_epayco()`  
**CWE:** CWE-346 (Origin Validation Error)

**Descripción:**  
El endpoint `/api/pagos/confirmacion` acepta peticiones de cualquier IP. Aunque tiene verificación de firma SHA256, un atacante con la firma correcta (o intentando ataques de replay) podría enviar confirmaciones falsas.

**Mitigación:**

```python
# Rangos IP de ePayco (verificar con su documentación actualizada)
EPAYCO_IPS = {'186.155.34.0/24', '190.91.232.0/24'}

import ipaddress

def is_epayco_ip(ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
        return any(addr in ipaddress.ip_network(net) for net in EPAYCO_IPS)
    except ValueError:
        return False

# En confirmacion_epayco():
if not is_epayco_ip(request.remote_addr):
    system_logger.warning(f"Webhook ePayco desde IP no autorizada: {request.remote_addr}")
    return jsonify({'error': 'No autorizado'}), 403
```

---

### 🟠 ALTO-04 — HSTS solo en modo no-debug

**Componente:** `backend/app.py` → `set_security_headers()`  
**CWE:** CWE-319 (Cleartext Transmission of Sensitive Information)

**Descripción:**  
El header `Strict-Transport-Security` solo se agrega cuando `app.debug == False`. En producción esto es correcto, pero si alguien despliega con `FLASK_DEBUG=1` por error, HSTS no se activa.

**Corrección:**

```python
# Cambiar la condición: activar HSTS si hay HTTPS, sin importar debug
if request.is_secure or os.getenv('FLASK_ENV') == 'production':
    response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload'
```

---

### 🟡 MEDIO-01 — Sin validación de tipo/formato de email en el formulario público

**Componente:** `backend/app.py` → `handle_submission()`, `crear_pago()`  
**CWE:** CWE-20 (Improper Input Validation)

**Descripción:**  
Los endpoints públicos aceptan cualquier string como email sin validación de formato. No causa SQL injection (SQLAlchemy lo previene), pero permite spam de datos inválidos en la BD.

**Corrección — agregar en `handle_submission()` y `crear_pago()`:**

```python
import re

EMAIL_RE = re.compile(r'^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$')

email = data.get('email', '').strip()
if not EMAIL_RE.match(email):
    return jsonify({'success': False, 'error': 'Email inválido'}), 400
```

---

### 🟡 MEDIO-02 — Logs con datos de pacientes en texto plano

**Componente:** `backend/app.py`, `security.py`  
**CWE:** CWE-532 (Insertion of Sensitive Information into Log File)

**Descripción:**  
Algunos logs incluyen emails y nombres de pacientes: `system_logger.info(f"Paciente registrado ID: {nuevo_paciente.id}")` — esto es aceptable. Pero mensajes de error con `str(e)` pueden incluir datos de la query (emails, nombres) dependiendo del error.

**Mitigación:**

```python
# En lugar de loggear str(e) completo:
except Exception as e:
    system_logger.error(f"Error en submit: {type(e).__name__}", exc_info=False)
    # exc_info=True solo en DEBUG, no en producción
```

---

### 🟡 MEDIO-03 — CORS permite subdominios wildcard de ngrok

**Componente:** `backend/app.py` → `CORS(...)`

**Descripción:**  
El CORS permite `https://*.ngrok-free.app` y `https://*.ngrok.io`. Cualquier subdominio de ngrok puede hacer requests a la API — esto incluye túneles de terceros.

**Mitigación para producción:**

```python
# En producción, eliminar los wildcards ngrok y usar solo el dominio real
allowed_origins = ["https://tu-dominio.com"]
if os.getenv('FLASK_ENV') != 'production':
    allowed_origins += [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://*.ngrok-free.app",
    ]

CORS(app, resources={r"/api/*": {"origins": allowed_origins}})
```

---

### 🟡 MEDIO-04 — Ausencia de CSRF en endpoints de formulario público

**Componente:** `backend/app.py` → `/api/submit`, `/api/pagos/crear`  
**CWE:** CWE-352 (Cross-Site Request Forgery)

**Descripción:**  
Los endpoints POST públicos no verifican un token CSRF. Dado que la API es REST con `Content-Type: application/json`, los ataques CSRF desde formularios HTML tradicionales están mitigados (el navegador bloquea POST JSON cross-origin). Sin embargo, si CORS tuviera una configuración más permisiva, sería vulnerable.

**Estado actual:** Riesgo bajo gracias a CORS restrictivo + `Content-Type: application/json`. El CAPTCHA en `/api/submit` y `/api/pagos/crear` mitiga adicionalmente el riesgo de automatización.

---

### 🟡 MEDIO-05 — Secreto hCaptcha en texto plano en logs (potencial)

**Componente:** `backend/app.py` → `verify_captcha()`

**Descripción:**  
Si la llamada a la API de hCaptcha falla con un error de conexión, el mensaje logeado no incluye el secreto. Sin embargo, si se añaden logs adicionales de debug en el futuro, podrían exponer el secreto.

**Mitigación:** Asegurarse de que el secreto nunca aparezca en logs. El código actual es correcto — solo registra el tipo de error.

---

### 🟡 MEDIO-06 — Módulo `gemini chat.py` con nombre con espacio

**Componente:** `backend/gemini chat.py`  
**CWE:** CWE-706 (Use of Incorrectly-Resolved Name or Reference)

**Descripción:**  
El archivo `gemini chat.py` tiene un espacio en el nombre, lo que puede causar problemas de importación y en algunos sistemas operativos al ejecutar scripts. No es una vulnerabilidad de seguridad directa, pero puede causar comportamientos inesperados.

**Corrección:** Renombrar a `gemini_chat.py`.

---

### 🔵 INFO-01 — Dependencias frontend sin auditoría automática

**Descripción:**  
No hay configuración de `npm audit` en CI/CD. Las dependencias de npm pueden tener vulnerabilidades conocidas.

**Recomendación:**

```bash
# Verificar vulnerabilidades
npm audit

# Corrección automática de las que no cambian API pública
npm audit fix

# En CI/CD agregar:
npm audit --audit-level=high
```

---

### 🔵 INFO-02 — Sin límite de tamaño en el body de requests

**Componente:** `backend/app.py`

**Descripción:**  
Flask no tiene configurado un límite explícito para el tamaño del body de los requests. Un atacante podría enviar payloads enormes para consumir memoria.

**Corrección:**

```python
# En Config class:
MAX_CONTENT_LENGTH = 1 * 1024 * 1024  # 1 MB máximo
```

---

### 🔵 INFO-03 — `console.error()` en frontend expone stack traces

**Componente:** `AppointmentModal.jsx`, `CitasManager.jsx`, otros

**Descripción:**  
Los `console.error(error)` en el frontend pueden mostrar información de la arquitectura interna (nombres de endpoints, estructura de datos) en las DevTools del navegador.

**Recomendación para producción:**

```javascript
// vite.config.js — eliminar console.error en build de producción
export default defineConfig({
  build: {
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,  // elimina todos los console.*
      }
    }
  }
})
```

---

### 🔵 INFO-04 — Token de Google en `google_user` en localStorage

**Componente:** `AdminLogin.jsx`

**Descripción:**  
Además del JWT, se guarda el objeto `google_user` en `localStorage`. No contiene el access token (ese va en `google_access_token`), pero incluye nombre, email y foto del admin.

**Recomendación:** Solo guardar el JWT. El nombre/email del usuario puede incluirse en el payload del JWT o pedirse al backend.

---

### 🔵 INFO-05 — Falta `X-Permitted-Cross-Domain-Policies` header

**Componente:** `backend/app.py` → `set_security_headers()`

**Descripción:**  
Header que impide que Adobe Flash/PDF carguen datos del dominio. Aunque Flash está obsoleto, es una buena práctica de hardening.

**Corrección:**

```python
response.headers['X-Permitted-Cross-Domain-Policies'] = 'none'
```

---

## Resumen de Correcciones Aplicadas en Esta Auditoría

| ID | Descripción | Estado |
|---|---|---|
| CRÍTICO-02 | Agregar CSP en headers | ⚠️ Pendiente (código documentado arriba) |
| ALTO-02 | Reducir JWT a 1h + logout endpoint | ⚠️ Pendiente |
| ALTO-03 | Whitelist IP ePayco en webhook | ⚠️ Pendiente |
| MEDIO-01 | Validación de email con regex | ⚠️ Pendiente |
| MEDIO-03 | CORS dinámico según entorno | ⚠️ Pendiente |
| INFO-02 | MAX_CONTENT_LENGTH = 1MB | ⚠️ Pendiente |
| INFO-05 | Header `X-Permitted-Cross-Domain-Policies` | ⚠️ Pendiente |
| — | CAPTCHA en `/api/pagos/crear` | ✅ Implementado |
| — | CAPTCHA en `/api/submit` | ✅ Implementado |
| — | CAPTCHA en `/api/auth/login` | ✅ Implementado |
| — | Rate limiting en todos los endpoints sensibles | ✅ Implementado |
| — | Verificación de firma SHA256 en webhook ePayco | ✅ Implementado |
| — | Cross-verificación con API REST de ePayco | ✅ Implementado |
| — | Headers de seguridad (X-Content-Type, X-Frame, etc.) | ✅ Implementado |
| — | DOMPurify para contenido HTML de Gmail | ✅ Implementado |
| — | CORS restrictivo (sin wildcard `*`) | ✅ Implementado |
| — | Cache-Control: no-store en endpoints sensibles | ✅ Implementado |

---

## Acciones Prioritarias Recomendadas

### Antes de ir a producción (obligatorio)

1. **Agregar Content-Security-Policy** (CRÍTICO-02) — copia el código del hallazgo al `set_security_headers()`.
2. **Reducir JWT a 1h** (ALTO-02) — `JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)`.
3. **Activar hCaptcha** — cambiar `HCAPTCHA_ENABLED=true` con secreto real.
4. **Agregar `MAX_CONTENT_LENGTH = 1 * 1024 * 1024`** a la clase Config.
5. **Eliminar wildcards ngrok del CORS** en producción.

### A mediano plazo (mejoras importantes)

6. **Migrar tokens de localStorage a cookies HttpOnly** (CRÍTICO-01) — requiere cambios en backend y frontend.
7. **Implementar logout con blocklist JWT** (ALTO-02).
8. **Whitelist de IPs de ePayco** en el webhook (ALTO-03).
9. **Validación de email con regex** en endpoints públicos (MEDIO-01).
10. **Configurar `drop_console: true`** en Vite para producción (INFO-03).

### Monitoreo continuo

- Revisar `backend/logs/sistema.log` diariamente.
- Ejecutar `npm audit` en cada `npm install` y en CI/CD.
- Revisar las alertas de rate limiting (aparecen en el log como WARNING).
- Monitorear el header `X-Response-Time` — valores >1000ms activan warning automáticamente.

---

*Informe generado automáticamente como parte del desarrollo del sistema. Para una auditoría certificada de seguridad, contratar un servicio de pentesting profesional.*
