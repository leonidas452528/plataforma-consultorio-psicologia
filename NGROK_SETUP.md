# 🚀 Doctora - Aplicación Web con ngrok

Esta aplicación web permite mostrar tu página al público usando ngrok para crear túneles seguros.

## 📋 Requisitos Previos

- ✅ Python 3.8+
- ✅ Node.js 16+
- ✅ ngrok (ya instalado)

## 🚀 Inicio Rápido

### Opción 1: Script Automático (Recomendado)

**Para Windows:**
```bash
# Ejecutar el script batch
start_with_ngrok.bat
```

**Para PowerShell:**
```powershell
# Ejecutar el script PowerShell
.\start_with_ngrok.ps1
```

### Opción 2: Manual

1. **Iniciar Backend:**
   ```bash
   cd backend
   python -m venv venv
   venv\Scripts\activate
   pip install -r requirements.txt
   python app.py
   ```

2. **En otra terminal, iniciar ngrok para backend:**
   ```bash
   ngrok http 5000
   ```

3. **En otra terminal, iniciar Frontend:**
   ```bash
   npm install
   npm run dev
   ```

4. **En otra terminal, iniciar ngrok para frontend:**
   ```bash
   ngrok http 5173
   ```

## 🌐 URLs Disponibles

### URLs Locales:
- **Backend:** http://localhost:5000
- **Frontend:** http://localhost:5173

### URLs Públicas (ngrok):
- **Backend:** https://[random-id].ngrok-free.app
- **Frontend:** https://[random-id].ngrok-free.app

## 🔍 Ver URLs de ngrok

Visita http://localhost:4040 para ver el dashboard de ngrok con las URLs exactas.

## ⚠️ Importante

- Las URLs de ngrok **cambian cada vez** que reinicias el servicio
- Para uso en producción, considera usar un dominio fijo
- ngrok gratuito tiene limitaciones de ancho de banda
- Los túneles gratuitos se cierran después de 2 horas

## 🛠️ Configuración Adicional

### Para URLs fijas (ngrok Pro):
1. Regístrate en ngrok.com
2. Obtén tu authtoken
3. Configura: `ngrok config add-authtoken YOUR_TOKEN`
4. Usa: `ngrok http 5000 --domain=your-custom-domain.ngrok-free.app`

### Variables de Entorno:
Crea un archivo `.env` en la carpeta `backend` con:
```
DB_USER=tu_usuario_db
DB_PASS=tu_password_db
DB_NAME=tu_base_datos
GOOGLE_API_KEY=tu_api_key_gemini
DASHBOARD_USER=admin
DASHBOARD_PASSWORD=admin
```

## 🐛 Solución de Problemas

### Error: "ngrok no encontrado"
- Verifica que ngrok esté instalado: `ngrok version`
- Reinicia tu terminal después de la instalación

### Error: "Puerto ya en uso"
- Cierra otros servicios que usen los puertos 5000 o 5173
- O cambia los puertos en la configuración

### Error CORS
- El backend ya está configurado para aceptar dominios ngrok
- Si persiste, verifica que el frontend use la URL correcta de ngrok

## 📞 Soporte

Si tienes problemas, verifica:
1. Que todos los servicios estén ejecutándose
2. Que las URLs de ngrok sean correctas
3. Que no haya errores en la consola del navegador
