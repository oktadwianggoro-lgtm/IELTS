@echo off
setlocal EnableExtensions
title Success IELTS - Jalankan Aplikasi
cd /d "%~dp0"

set "LOGDIR=%~dp0storage\logs"
if not exist "%LOGDIR%" mkdir "%LOGDIR%" >nul 2>nul
set "LOG=%LOGDIR%\launcher.log"
echo ===== %DATE% %TIME% ===== > "%LOG%"

echo.
echo  ==========================================
echo    SUCCESS IELTS - Menjalankan aplikasi...
echo  ==========================================
echo    Log lengkap: storage\logs\launcher.log
echo.

rem Jaringan korporat / TLS inspection (lihat README, D-007)
set "NODE_OPTIONS=--use-system-ca"
set "APP_URL=http://localhost:3000"

rem ---- 0. Sudah berjalan? ----
netstat -ano | findstr /R /C:":3000 .*LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo [i] Aplikasi sudah berjalan di %APP_URL% - membuka browser.
  start "" %APP_URL%
  timeout /t 3 /nobreak >nul
  exit /b 0
)

rem ---- 1. Node.js ----
where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js belum terpasang. Unduh dari https://nodejs.org ^(versi 24 atau lebih baru^).
  goto :fail
)
for /f "delims=" %%v in ('node --version') do set "NODEVER=%%v"
echo [1/6] Node.js %NODEVER% ditemukan.

rem ---- 2. File .env ----
if not exist ".env" (
  echo [i] File .env belum ada, menyalin dari .env.example ...
  copy /y ".env.example" ".env" >nul
  echo [!] Periksa isi .env ^(AUTH_SECRET, DATABASE_URL^) bila login bermasalah.
)

rem ---- 3. Dependency (pasang ulang bila package-lock.json berubah) ----
set "NEED_INSTALL="
if not exist "node_modules\.package-lock.json" set "NEED_INSTALL=1"
if not defined NEED_INSTALL (
  for /f %%r in ('powershell -NoProfile -Command "if ((Get-Item package-lock.json).LastWriteTime -gt (Get-Item node_modules\.package-lock.json).LastWriteTime) { 'yes' }"') do set "NEED_INSTALL=1"
)
if defined NEED_INSTALL (
  echo [2/6] Memasang dependency ^(npm install^), bisa beberapa menit ...
  call npm install >> "%LOG%" 2>&1
  if errorlevel 1 ( set "STEP=npm install" & goto :stepfail )
) else (
  echo [2/6] Dependency sudah terpasang.
)

rem ---- 4. Docker + database ----
docker info >nul 2>nul
if not errorlevel 1 goto :dockerready
echo [3/6] Docker belum berjalan, membuka Docker Desktop ...
if not exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
  echo [X] Docker Desktop tidak ditemukan. Pasang dari https://www.docker.com/products/docker-desktop
  goto :fail
)
start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
set /a tries=0
:waitdocker
timeout /t 3 /nobreak >nul
docker info >nul 2>nul
if not errorlevel 1 goto :dockerready
set /a tries+=1
if %tries% GEQ 80 (
  echo [X] Docker tidak siap setelah 4 menit. Buka Docker Desktop secara manual lalu coba lagi.
  goto :fail
)
echo       menunggu Docker ... (%tries%/80)
goto :waitdocker
:dockerready
echo [3/6] Menyalakan database PostgreSQL ...
docker compose -f docker-compose.dev.yml up -d --wait >> "%LOG%" 2>&1
if errorlevel 1 ( set "STEP=docker compose up" & goto :stepfail )

rem ---- 5. Prisma client, migrasi, seed ----
echo [4/6] Menyiapkan database ^(prisma generate, migrate, seed^) ...
call npx prisma generate >> "%LOG%" 2>&1
if errorlevel 1 ( set "STEP=prisma generate" & goto :stepfail )
call npx prisma migrate deploy >> "%LOG%" 2>&1
if errorlevel 1 ( set "STEP=prisma migrate deploy" & goto :stepfail )
call npx prisma db seed >> "%LOG%" 2>&1
if errorlevel 1 ( set "STEP=prisma db seed" & goto :stepfail )

rem ---- 6. Materi (tidak fatal: aplikasi tetap jalan dengan materi lama) ----
echo [5/6] Memuat dan menerbitkan materi pelajaran ...
call npm run content:import:publish >> "%LOG%" 2>&1
if errorlevel 1 (
  echo [!] Materi baru GAGAL dimuat - aplikasi tetap dijalankan dengan materi yang sudah ada.
  echo     Detail ada di storage\logs\launcher.log ^(cari "content:import"^).
) else (
  echo       Materi siap.
)

rem ---- 7. Server + buka browser saat server benar-benar siap ----
echo [6/6] Menjalankan server di %APP_URL%
echo        Browser akan terbuka otomatis. Tutup jendela ini untuk menghentikan aplikasi.
echo        Jika muncul pertanyaan upgrade Next.js, pilih "Skip" atau "Dismiss" untuk melanjutkan.
echo.
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "for($i=0;$i -lt 120;$i++){try{Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 '%APP_URL%/login' | Out-Null; Start-Process '%APP_URL%'; break}catch{Start-Sleep 2}}"
call npm run dev
echo.
echo  Server berhenti.
pause
exit /b 0

:stepfail
echo.
echo [X] Langkah "%STEP%" gagal. 30 baris terakhir log:
echo ---------------------------------------------------------------
powershell -NoProfile -Command "Get-Content -Tail 30 '%LOG%'"
echo ---------------------------------------------------------------
:fail
echo.
echo  Aplikasi gagal dijalankan. Kirim isi storage\logs\launcher.log bila perlu bantuan.
pause
exit /b 1
