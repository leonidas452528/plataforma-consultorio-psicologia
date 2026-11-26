@echo off
setlocal
setlocal enabledelayedexpansion

REM Cambiar al directorio donde se encuentra el script
cd /d "%~dp0"

echo 🚀 Iniciando aplicación Doctora con ngrok...
echo.

REM Detener cualquier instancia de ngrok en ejecución para evitar conflictos
echo 🛑 Deteniendo instancias de ngrok existentes...
taskkill /F /IM ngrok.exe >nul 2>&1
echo.

REM Verificar que ngrok esté instalado
ngrok version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ ngrok no está instalado o no está en el PATH
    echo Por favor instala ngrok desde: https://ngrok.com/download
    pause
    exit /b 1
)

REM Verificar que Python esté disponible
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python no está instalado o no está en el PATH
    pause
    exit /b 1
)

REM Verificar que Node.js esté disponible
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js no está instalado o no está en el PATH
    pause
    exit /b 1
)

echo ✅ Todas las dependencias están disponibles
echo.

REM --- Backend ---
echo 📦 Iniciando backend Flask...
cd backend

REM Crear y activar entorno virtual si no existe
if not exist "venv" (
    echo ⚠️  Creando entorno virtual para el backend...
    python -m venv venv
    if %errorlevel% neq 0 (
        echo ❌ Error creando el entorno virtual.
        pause
        exit /b 1
    )
    call "venv\Scripts\activate.bat"
    echo 🐍 Instalando dependencias del backend (pip)...
    pip install -r requirements.txt
) else (
    call "venv\Scripts\activate.bat"
)

echo 🌐 Iniciando backend Flask en puerto 5000...
start "Flask Backend" cmd /k "python app.py"
cd ..

REM --- Frontend ---
echo 📦 Iniciando frontend Vite...
cd frontend

if not exist "node_modules" (
    echo 📦 Instalando dependencias del frontend (npm)...
    npm install
)

echo 🎨 Iniciando servidor de desarrollo Vite...
start "Vite Frontend" cmd /k "npm run dev"
cd ..

echo 🔗 Creando túneles ngrok para backend y frontend...
start "ngrok Tunnels" cmd /k "ngrok start --all --config ngrok.yml"

REM Esperar un momento para que los servicios se inicien
echo ⏳ Esperando a que los servicios se inicien...
timeout /t 5 /nobreak >nul

echo.
echo ============================================================
echo 🎉 ¡Aplicación iniciada exitosamente!
echo ============================================================
echo.
echo 📋 URLs disponibles:
echo • Backend local: http://localhost:5000
echo • Frontend local: http://localhost:5173
echo.
echo 🌍 URLs públicas (ngrok):
echo • Backend público: https://[ngrok-url].ngrok-free.app
echo • Frontend público: https://[ngrok-url].ngrok-free.app
echo.
echo 💡 Para ver las URLs exactas de ngrok:
echo    Visita: http://localhost:4040
echo.
echo ⚠️  IMPORTANTE:
echo • Las URLs de ngrok cambian cada vez que reinicias
echo • Para uso en producción, considera usar un dominio fijo
echo • Cierra las ventanas de comandos para detener los servicios
echo.
endlocal
endlocal
pause
