@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Instala Node.js 22.12 o posterior para abrir SPORTPRO.
  pause
  exit /b 1
)
if not exist "node_modules\tsx\package.json" (
  echo Instalando dependencias...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo No se pudieron instalar las dependencias.
    pause
    exit /b 1
  )
)
echo Abre http://localhost:3000 en tu navegador.
start "" "http://localhost:3000"
call npm run dev
pause
