# Script para iniciar la aplicación con ngrok
# Este script inicia el backend Flask y crea un túnel público con ngrok

Write-Host "🚀 Iniciando aplicación Doctora con ngrok..." -ForegroundColor Green

# Detener cualquier instancia de ngrok en ejecución para evitar conflictos
Write-Host "🛑 Deteniendo instancias de ngrok existentes..." -ForegroundColor Yellow
Get-Process ngrok -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host ""

# Verificar que ngrok esté instalado
try {
    $ngrokVersion = ngrok version 2>$null
    Write-Host "✅ ngrok encontrado: $ngrokVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ ngrok no está instalado o no está en el PATH" -ForegroundColor Red
    Write-Host "Por favor instala ngrok desde: https://ngrok.com/download" -ForegroundColor Yellow
    exit 1
}

# Verificar que Python esté disponible
try {
    $pythonVersion = python --version 2>$null
    Write-Host "✅ Python encontrado: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Python no está instalado o no está en el PATH" -ForegroundColor Red
    exit 1
}

# Verificar que Node.js esté disponible
try {
    $nodeVersion = node --version 2>$null
    Write-Host "✅ Node.js encontrado: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js no está instalado o no está en el PATH" -ForegroundColor Red
    exit 1
}

# Función para limpiar procesos al salir
function Cleanup {
    Write-Host "`n🛑 Cerrando procesos..." -ForegroundColor Yellow
    if ($flaskProcess -and !$flaskProcess.HasExited) {
        $flaskProcess.Kill()
        Write-Host "✅ Proceso Flask cerrado" -ForegroundColor Green
    }
    if ($ngrokProcess -and !$ngrokProcess.HasExited) {
        $ngrokProcess.Kill()
        Write-Host "✅ Proceso ngrok cerrado" -ForegroundColor Green
    }
    if ($viteProcess -and !$viteProcess.HasExited) {
        $viteProcess.Kill()
        Write-Host "✅ Proceso Vite cerrado" -ForegroundColor Green
    }
}

# Configurar manejo de Ctrl+C
$null = Register-EngineEvent PowerShell.Exiting -Action { Cleanup }

Write-Host "`n📦 Instalando dependencias del backend..." -ForegroundColor Cyan
Set-Location backend
if (Test-Path "venv") {
    Write-Host "✅ Entorno virtual encontrado" -ForegroundColor Green
} else {
    Write-Host "⚠️  Creando entorno virtual..." -ForegroundColor Yellow
    python -m venv venv
}

# Activar entorno virtual
& ".\venv\Scripts\Activate.ps1"
pip install -r requirements.txt

Write-Host "`n🌐 Iniciando backend Flask en puerto 5000..." -ForegroundColor Cyan
$flaskProcess = Start-Process python -ArgumentList "app.py" -PassThru -WindowStyle Hidden

# Esperar un momento para que Flask se inicie
Start-Sleep -Seconds 3

Write-Host "`n📦 Instalando dependencias del frontend..." -ForegroundColor Cyan
Set-Location ..
if (!(Test-Path "node_modules")) {
    npm install
}

Write-Host "`n🎨 Iniciando servidor de desarrollo Vite..." -ForegroundColor Cyan
$viteProcess = Start-Process npm -ArgumentList "run", "dev" -PassThru -WindowStyle Hidden

# Esperar un momento para que los servicios se inicien
Start-Sleep -Seconds 5

Write-Host "`n🔗 Creando túneles ngrok para backend y frontend..." -ForegroundColor Cyan
$ngrokProcess = Start-Process ngrok -ArgumentList "start", "--all", "--config", "ngrok.yml" -PassThru -WindowStyle Hidden

# Esperar un momento para que el segundo ngrok se inicie
Start-Sleep -Seconds 5

Write-Host "`n" + "="*60 -ForegroundColor Green
Write-Host "🎉 ¡Aplicación iniciada exitosamente!" -ForegroundColor Green
Write-Host "="*60 -ForegroundColor Green

Write-Host "`n📋 URLs disponibles:" -ForegroundColor Cyan
Write-Host "• Backend local: http://localhost:5000" -ForegroundColor White
Write-Host "• Frontend local: http://localhost:5173" -ForegroundColor White

Write-Host "`n🌍 URLs públicas (ngrok):" -ForegroundColor Cyan
try {
    Start-Sleep -Seconds 2 # Dar tiempo a la API de ngrok para que esté disponible
    $ngrokApiResult = Invoke-RestMethod -Uri "http://localhost:4040/api/tunnels"
    $backendUrl = ($ngrokApiResult.tunnels | Where-Object { $_.name -eq 'backend' }).public_url
    $frontendUrl = ($ngrokApiResult.tunnels | Where-Object { $_.name -eq 'frontend' }).public_url

    Write-Host "• Backend público: $backendUrl" -ForegroundColor White
    Write-Host "• Frontend público: $frontendUrl" -ForegroundColor White
} catch {
    Write-Host "• No se pudieron obtener las URLs de ngrok automáticamente." -ForegroundColor Yellow
    Write-Host "• Revisa el dashboard de ngrok para verlas." -ForegroundColor Yellow
}

Write-Host "`n💡 Para ver las URLs exactas de ngrok:" -ForegroundColor Yellow
Write-Host "   Visita: http://localhost:4040" -ForegroundColor White

Write-Host "`n⚠️  IMPORTANTE:" -ForegroundColor Red
Write-Host "• Las URLs de ngrok cambian cada vez que reinicias" -ForegroundColor Yellow
Write-Host "• Para uso en producción, considera usar un dominio fijo" -ForegroundColor Yellow
Write-Host "• Presiona Ctrl+C para detener todos los servicios" -ForegroundColor Yellow

Write-Host "`n🔄 Servicios ejecutándose..." -ForegroundColor Green
Write-Host "Presiona Ctrl+C para detener todos los servicios" -ForegroundColor Yellow

# Mantener el script ejecutándose
try {
    while ($true) {
        Start-Sleep -Seconds 1
        
        # Verificar que los procesos sigan ejecutándose
        if ($flaskProcess.HasExited) {
            Write-Host "❌ El proceso Flask se cerró inesperadamente" -ForegroundColor Red
            break
        }
        if ($ngrokProcess.HasExited) {
            Write-Host "❌ El proceso ngrok se cerró inesperadamente" -ForegroundColor Red
            break
        }
        if ($viteProcess.HasExited) {
            Write-Host "❌ El proceso Vite se cerró inesperadamente" -ForegroundColor Red
            break
        }
    }
} catch {
    Write-Host "`n🛑 Deteniendo servicios..." -ForegroundColor Yellow
} finally {
    Cleanup
    Write-Host "`n👋 ¡Hasta luego!" -ForegroundColor Green
}
