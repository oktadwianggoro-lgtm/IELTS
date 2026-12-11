@echo off
setlocal EnableExtensions
title Success IELTS - Jalankan Aplikasi
cd /d "%~dp0"

echo.
echo  ==========================================
echo    SUCCESS IELTS - Menjalankan aplikasi...
echo  ==========================================
echo.

rem Jaringan korporat / TLS inspection (lihat README, D-007)
set "NODE_OPTIONS=--use-system-ca"

rem ---- 1. Cek Node.js ----
where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js belum terpasang. Unduh dari https://nodejs.org lalu jalankan ulang.
  goto :fail
)

rem ---- 2. File .env ----
if not exist ".env" (
  echo [i] File .env belum ada, menyalin dari .env.example ...
  copy /y ".env.example" ".env" >nul
  echo [!] Periksa isi .env ^(AUTH_SECRET dll.^) bila login bermasalah.
)

rem ---- 3. Dependency ----
if not exist "node_modules" (
  echo [1/5] Memasang dependency ^(npm install^), hanya sekali ...
  call npm install || goto :fail
) else (
  echo [1/5] Dependency sudah terpasang.
)

rem ---- 4. Docker + database ----
docker info >nul 2>nul
if not errorlevel 1 goto :dockerready
echo [2/5] Docker belum berjalan, membuka Docker Desktop ...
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
if %tries% GEQ 60 (
  echo [X] Docker tidak siap setelah 3 menit.
  goto :fail
)
echo       menunggu Docker ... (%tries%/60)
goto :waitdocker
:dockerready
echo [2/5] Menyalakan database PostgreSQL ...
docker compose -f docker-compose.dev.yml up -d --wait || goto :fail

rem ---- 5. Migrasi, seed, konten ----
echo [3/5] Memperbarui struktur database ...
call npx prisma migrate deploy || goto :fail
call npx prisma db seed || goto :fail
echo [4/5] Memuat materi pelajaran ke database ...
call npm run content:import:publish || goto :fail

rem ---- 6. Buka browser lalu jalankan server ----
echo [5/5] Menjalankan server di http://localhost:3000
echo        Browser akan terbuka otomatis. Tutup jendela ini untuk menghentikan aplikasi.
echo.
start "" /min cmd /c "timeout /t 10 /nobreak >nul & start http://localhost:3000"
call npm run dev
goto :eof

:fail
echo.
echo  Aplikasi gagal dijalankan. Lihat pesan di atas.
pause
exit /b 1
