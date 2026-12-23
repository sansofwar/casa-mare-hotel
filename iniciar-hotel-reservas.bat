@echo off
setlocal
cd /d "%~dp0"

echo [Brisa Mar Hotel] Verificando dependencias...
if not exist "node_modules" (
  call npm.cmd install
  if errorlevel 1 (
    echo Falha ao instalar dependencias.
    pause
    exit /b 1
  )
)

if not exist ".env" (
  copy /Y ".env.example" ".env" >nul
)

if not exist "prisma\dev.db" (
  echo [Brisa Mar Hotel] Preparando banco SQLite inicial...
  call npm.cmd run db:push
  if errorlevel 1 (
    echo Falha ao sincronizar banco Prisma.
    pause
    exit /b 1
  )
  call npm.cmd run db:seed
  if errorlevel 1 (
    echo Falha ao popular banco de demonstracao.
    pause
    exit /b 1
  )
)

echo [Brisa Mar Hotel] Abrindo http://localhost:3008 no navegador...
start "" "http://localhost:3008"
call npm.cmd run dev
