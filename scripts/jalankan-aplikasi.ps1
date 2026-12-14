# Success IELTS - jalankan aplikasi di komputer lokal.
#
# Urutan: cek port -> Node.js -> .env -> npm install -> PostgreSQL -> Prisma -> materi -> server + browser.
# Aman dijalankan berulang: yang sudah berjalan/terpasang tidak diulang.
#
# Basis data memakai PostgreSQL yang terpasang di Windows (C:\Program Files\PostgreSQL\<versi>),
# tetapi dengan folder data SENDIRI di .local\pgdata dan port SENDIRI, jadi tidak menyentuh
# database aplikasi lain. Docker hanya dipakai bila PostgreSQL tidak terpasang.
#
# Mode PRODUKSI (default): `next build` sekali lalu `next start` - halaman terbuka dalam
# puluhan milidetik. Build hanya diulang bila kode berubah. Langkah persiapan lain
# (prisma generate, seed, impor materi) juga hanya diulang bila sumbernya berubah,
# jadi membuka aplikasi kedua kalinya jauh lebih cepat.
#
# Opsi:
#   -Dev          mode pengembangan (`next dev`, hot reload) - lebih lambat, untuk mengubah kode.
#   -BuildUlang   paksa build produksi ulang.
#   -TanpaServer  siapkan semuanya, tapi jangan jalankan server (untuk pengujian).

param([switch]$TanpaServer, [switch]$Dev, [switch]$BuildUlang)

$ErrorActionPreference = 'Stop'

# ---------------- Pengaturan ----------------
# 3000 = aplikasi lain (CPNS), 3100 = E2E Playwright, 5432/5433 = PostgreSQL lain.
$AppPort = 3200
$DbPort  = 5434
$DbUser  = 'success_ielts'
$DbPass  = 'success_ielts_dev'
$DbName  = 'success_ielts'

$root   = Split-Path $PSScriptRoot -Parent
$AppUrl = "http://localhost:$AppPort"
$DbUrl  = "postgresql://${DbUser}:${DbPass}@localhost:${DbPort}/${DbName}?schema=public"
$local  = Join-Path $root '.local'
$pgData = Join-Path $local 'pgdata'
$pgLog  = Join-Path $local 'pg.log'
$logDir = Join-Path $root 'storage\logs'
$log    = Join-Path $logDir 'launcher.log'

Set-Location $root
New-Item -ItemType Directory -Force $logDir, $local | Out-Null
Set-Content -Path $log -Value "===== $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') =====" -Encoding UTF8

# Jaringan korporat / TLS inspection (lihat README, D-007)
$env:NODE_OPTIONS = '--use-system-ca'

$Host.UI.RawUI.WindowTitle = 'Success IELTS'

# ---------------- Bantuan ----------------
function Stop-Gagal([string]$pesan) {
  Write-Host ''
  Write-Host "[X] $pesan" -ForegroundColor Red
  if (Test-Path $log) {
    Write-Host '---------------- 30 baris terakhir log ----------------'
    Get-Content $log -Tail 30 | ForEach-Object { Write-Host $_ }
    Write-Host '-------------------------------------------------------'
  }
  Write-Host 'Log lengkap: storage\logs\launcher.log'
  Read-Host 'Tekan Enter untuk menutup'
  exit 1
}

# Jalankan program, semua keluarannya masuk log. Mengembalikan exit code.
function Invoke-Langkah([string]$nama, [string]$exe, [string[]]$argumen) {
  Add-Content -Path $log -Value "---- $nama ----"
  $eap = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & $exe @argumen 2>&1 | ForEach-Object { "$_" } | Add-Content -Path $log
  $code = $LASTEXITCODE
  $ErrorActionPreference = $eap
  return $code
}

function Invoke-Wajib([string]$nama, [string]$exe, [string[]]$argumen) {
  $code = Invoke-Langkah $nama $exe $argumen
  if ($code -ne 0) { Stop-Gagal "Langkah '$nama' gagal (kode $code)." }
}

# Baris perintah proses yang LISTEN di port tsb ($null = port kosong, '' = tidak terbaca).
function Get-PemilikPort([int]$port) {
  $c = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $c) { return $null }
  $p = Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)" -ErrorAction SilentlyContinue
  # Nama proses ikut disertakan: wslrelay.exe (port Docker/WSL) punya baris
  # perintah tanpa namanya sendiri, jadi deteksi Docker butuh namanya.
  if ($p -and $p.CommandLine) { return "$($p.Name) $([string]$p.CommandLine)" }
  if ($p) { return [string]$p.Name }
  return ''
}

# Apakah proses itu berasal dari folder aplikasi ini?
function Test-MilikSendiri([string]$cmdline) {
  if (-not $cmdline) { return $false }
  $norm = $cmdline.Replace('/', '\').ToLower()
  return $norm.Contains(($root.TrimEnd('\') + '\').ToLower())
}

function Test-Port([int]$port) { $null -ne (Get-PemilikPort $port) }

# ---- Penanda "sudah dikerjakan" (.local\stamps) ----
# Sebuah langkah dilewati bila waktu ubah terbaru dari semua file masukannya sama dengan
# yang dicatat saat langkah itu terakhir berhasil.
$stampDir = Join-Path $local 'stamps'
New-Item -ItemType Directory -Force $stampDir | Out-Null

function Get-SidikJari([string[]]$masukan) {
  $terbaru = [datetime]::MinValue
  foreach ($rel in $masukan) {
    $path = Join-Path $root $rel
    if (-not (Test-Path $path)) { continue }
    $item = Get-Item $path
    if ($item.PSIsContainer) {
      $f = Get-ChildItem $path -Recurse -File -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
      if ($f -and $f.LastWriteTimeUtc -gt $terbaru) { $terbaru = $f.LastWriteTimeUtc }
    } elseif ($item.LastWriteTimeUtc -gt $terbaru) { $terbaru = $item.LastWriteTimeUtc }
  }
  return [string]$terbaru.Ticks
}
function Test-PerluUlang([string]$nama, [string]$sidik) {
  $f = Join-Path $stampDir "$nama.txt"
  if (-not (Test-Path $f)) { return $true }
  return ((Get-Content $f -Raw).Trim() -ne $sidik)
}
function Set-Stamp([string]$nama, [string]$sidik) {
  Set-Content -Path (Join-Path $stampDir "$nama.txt") -Value $sidik -Encoding ASCII
}
# Masukan build produksi (dipakai di langkah 0 dan 5b).
$buildMasukan = @('app', 'components', 'lib', 'types', 'public', 'prisma\schema.prisma',
  'auth.ts', 'proxy.ts', 'next.config.ts', 'tsconfig.json', 'package-lock.json', '.env')
function Clear-Stamps { Get-ChildItem $stampDir -File -ErrorAction SilentlyContinue | Remove-Item -Force }

function Find-PgBin {
  $cands = Get-ChildItem "$env:ProgramFiles\PostgreSQL\*\bin\pg_ctl.exe" -ErrorAction SilentlyContinue |
    Sort-Object { [int]($_.Directory.Parent.Name -replace '\D', '') } -Descending
  if ($cands) { return $cands[0].DirectoryName }
  $cmd = Get-Command pg_ctl.exe -ErrorAction SilentlyContinue
  if ($cmd) { return Split-Path $cmd.Source -Parent }
  return $null
}

Write-Host ''
Write-Host ' ==========================================' -ForegroundColor Cyan
Write-Host '   SUCCESS IELTS - Menjalankan aplikasi...' -ForegroundColor Cyan
Write-Host ' ==========================================' -ForegroundColor Cyan
Write-Host "   Alamat     : $AppUrl"
Write-Host '   Log lengkap: storage\logs\launcher.log'
Write-Host ''

# ---------------- 0. Port aplikasi ----------------
# (-TanpaServer tidak menjalankan server, jadi server yang sedang berjalan dibiarkan.)
$pemilik = if ($TanpaServer) { $null } else { Get-PemilikPort $AppPort }
if ($null -ne $pemilik) {
  # `next dev` melayani lewat proses anak start-server.js; `next start` melayani sendiri.
  $polaDev = 'next(\.js|\.cmd)?"?\s+dev|start-server\.js'
  $berjalanDev = $pemilik -match $polaDev
  # Server produksi yang berjalan memakai build lama bila kodenya sudah berubah
  # (mis. setelah git pull) -> jangan cuma buka browser, tapi ganti servernya.
  $buildBasi = (-not $Dev) -and (-not $berjalanDev) -and (Test-PerluUlang 'next-build' (Get-SidikJari $buildMasukan))
  if ((Test-MilikSendiri $pemilik) -and ($Dev -or -not $berjalanDev) -and -not $buildBasi) {
    Write-Host "[i] Aplikasi sudah berjalan di $AppUrl - membuka browser." -ForegroundColor Green
    Start-Process $AppUrl
    Start-Sleep 2
    exit 0
  }
  if (Test-MilikSendiri $pemilik) {
    # Server lama aplikasi ini masih mode pengembangan (lambat) -> hentikan, ganti produksi.
    if ($buildBasi) {
      Write-Host '[i] Kode aplikasi berubah - menghentikan server lama agar versi terbaru dibangun ...' -ForegroundColor Yellow
    } else {
      Write-Host '[i] Menghentikan server mode pengembangan yang lama (diganti mode produksi) ...' -ForegroundColor Yellow
    }
    $polaServer = 'next(\.js|\.cmd)?"?\s+(dev|start)|start-server\.js'
    $rootLow = ($root.TrimEnd('\') + '\').ToLower()
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
      Where-Object { $_.CommandLine -and $_.CommandLine.Replace('/', '\').ToLower().Contains($rootLow) -and $_.CommandLine -match $polaServer } |
      ForEach-Object { & taskkill.exe /T /F /PID $_.ProcessId 2>&1 | Out-Null }
    for ($i = 0; $i -lt 15 -and (Test-Port $AppPort); $i++) { Start-Sleep 1 }
    if (Test-Port $AppPort) { Stop-Gagal "Server lama di port $AppPort tidak bisa dihentikan. Tutup jendelanya lalu jalankan lagi." }
  }
  else {
    Stop-Gagal "Port $AppPort sudah dipakai program lain. Ubah `$AppPort di scripts\jalankan-aplikasi.ps1 ke port yang kosong."
  }
}

# ---------------- 1. Node.js ----------------
$node = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $node) { Stop-Gagal 'Node.js belum terpasang. Unduh dari https://nodejs.org (versi 24 atau lebih baru).' }
$nodeVer = (& node.exe --version).Trim()
$nodeMajor = [int](($nodeVer.TrimStart('v') -split '\.')[0])
if ($nodeMajor -lt 24) { Stop-Gagal "Node.js $nodeVer terlalu lama. Pasang versi 24 atau lebih baru dari https://nodejs.org." }
Write-Host "[1/6] Node.js $nodeVer ditemukan."

# ---------------- 2. File .env ----------------
$envFile = Join-Path $root '.env'
$envLines = @()
if (Test-Path $envFile) { $envLines = @(Get-Content $envFile) }
function Get-EnvValue([string]$key) {
  $l = $envLines | Where-Object { $_ -match "^\s*$key\s*=" } | Select-Object -First 1
  if ($l) { return ($l -replace "^\s*$key\s*=\s*", '').Trim('"') }
  return $null
}
$tambah = @()
if (-not (Get-EnvValue 'DATABASE_URL'))        { $tambah += "DATABASE_URL=$DbUrl" }
if (-not (Get-EnvValue 'AUTH_SECRET')) {
  $b = New-Object byte[] 32
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  $tambah += 'AUTH_SECRET=' + [Convert]::ToBase64String($b)
}
if (-not (Get-EnvValue 'NEXT_PUBLIC_APP_URL')) { $tambah += "NEXT_PUBLIC_APP_URL=$AppUrl" }
if (-not (Get-EnvValue 'PAYMENTS_ENABLED'))    { $tambah += 'PAYMENTS_ENABLED=false' }
if ($tambah.Count -gt 0) {
  $envLines += $tambah
  Set-Content -Path $envFile -Value $envLines -Encoding ASCII
  Write-Host "[2/6] .env dilengkapi: $(($tambah | ForEach-Object { ($_ -split '=')[0] }) -join ', ')."
} else {
  Write-Host '[2/6] .env sudah lengkap.'
}
$dbUrlEnv = Get-EnvValue 'DATABASE_URL'
if ($dbUrlEnv -notmatch "@(localhost|127\.0\.0\.1):$DbPort/") {
  Write-Host "[!] DATABASE_URL di .env tidak menunjuk ke localhost:$DbPort (database aplikasi ini)." -ForegroundColor Yellow
}

# ---------------- 3. Dependency ----------------
$lockSrc = Join-Path $root 'package-lock.json'
$lockDst = Join-Path $root 'node_modules\.package-lock.json'
$needInstall = (-not (Test-Path $lockDst)) -or ((Get-Item $lockSrc).LastWriteTime -gt (Get-Item $lockDst).LastWriteTime)
if ($needInstall) {
  Write-Host '[3/6] Memasang dependency (npm install), bisa beberapa menit ...'
  Invoke-Wajib 'npm install' 'npm.cmd' @('install', '--no-audit', '--no-fund')
} else {
  Write-Host '[3/6] Dependency sudah terpasang.'
}

# ---------------- 4. PostgreSQL ----------------
$pgBin = Find-PgBin
$pemilikDb = Get-PemilikPort $DbPort
if ($null -ne $pemilikDb) {
  $isDocker = $pemilikDb -match 'com\.docker|wslrelay|vpnkit'
  if (-not (Test-MilikSendiri $pemilikDb) -and -not $isDocker) {
    Stop-Gagal "Port $DbPort sudah dipakai program lain. Ubah `$DbPort di scripts\jalankan-aplikasi.ps1 (dan DATABASE_URL di .env)."
  }
  Write-Host "[4/6] Database sudah berjalan (port $DbPort)."
}
elseif ($pgBin) {
  if (-not (Test-Path (Join-Path $pgData 'PG_VERSION'))) {
    Write-Host "[4/6] Membuat database baru di .local\pgdata (sekali saja) ..."
    if (Test-Path $pgData) { Remove-Item -Recurse -Force $pgData }
    $pwFile = Join-Path $local 'pw.tmp'
    Set-Content -Path $pwFile -Value $DbPass -Encoding ASCII
    $code = Invoke-Langkah 'initdb' (Join-Path $pgBin 'initdb.exe') @('-D', $pgData, '-U', $DbUser, "--pwfile=$pwFile", '-A', 'scram-sha-256', '-E', 'UTF8', '--locale=C')
    Remove-Item $pwFile -Force -ErrorAction SilentlyContinue
    if ($code -ne 0) {
      Remove-Item -Recurse -Force $pgData -ErrorAction SilentlyContinue
      Stop-Gagal 'Gagal membuat folder database (initdb).'
    }
    Add-Content -Path (Join-Path $pgData 'postgresql.conf') -Value "`nlisten_addresses = 'localhost'`nport = $DbPort"
    Clear-Stamps  # database kosong: seed & materi wajib diisi ulang
  }
  Write-Host "[4/6] Menyalakan PostgreSQL (port $DbPort) ..."
  # Dijalankan terpisah & tersembunyi agar database tetap hidup walau jendela ini ditutup.
  Start-Process (Join-Path $pgBin 'pg_ctl.exe') -WindowStyle Hidden -ArgumentList "start -D `"$pgData`" -l `"$pgLog`" -o `"-p $DbPort`""
  for ($i = 0; $i -lt 40 -and -not (Test-Port $DbPort); $i++) { Start-Sleep 1 }
  if (-not (Test-Port $DbPort)) {
    Add-Content -Path $log -Value '---- .local\pg.log ----'
    if (Test-Path $pgLog) { Get-Content $pgLog -Tail 30 | Add-Content -Path $log }
    Stop-Gagal 'PostgreSQL gagal menyala.'
  }
}
else {
  $docker = Get-Command docker.exe -ErrorAction SilentlyContinue
  if (-not $docker) {
    Stop-Gagal 'PostgreSQL belum terpasang. Pasang PostgreSQL dari https://www.postgresql.org/download/windows/ lalu jalankan lagi.'
  }
  Write-Host '[4/6] PostgreSQL tidak terpasang, memakai Docker ...'
  # Docker Desktop belum menyala -> nyalakan dan tunggu mesinnya siap (maks. 3 menit).
  if ((Invoke-Langkah 'docker info' 'docker.exe' @('info')) -ne 0) {
    $dd = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
    if (-not (Test-Path $dd)) {
      Stop-Gagal 'Docker tidak berjalan dan Docker Desktop tidak ditemukan. Nyalakan Docker lalu jalankan lagi.'
    }
    Write-Host '      Menyalakan Docker Desktop, bisa 1-2 menit ...' -ForegroundColor Yellow
    Start-Process $dd
    $siap = $false
    for ($i = 0; $i -lt 90; $i++) {
      Start-Sleep 2
      $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
      & docker.exe info 2>&1 | Out-Null
      $siap = ($LASTEXITCODE -eq 0)
      $ErrorActionPreference = $eap
      if ($siap) { break }
    }
    if (-not $siap) {
      Stop-Gagal 'Docker Desktop tidak siap dalam 3 menit. Buka Docker Desktop, tunggu sampai "Engine running", lalu jalankan lagi.'
    }
  }
  Invoke-Wajib 'docker compose up' 'docker.exe' @('compose', '-f', 'docker-compose.dev.yml', 'up', '-d', '--wait')
}

# Pastikan database aplikasi ada (initdb hanya membuat database "postgres").
if ($pgBin -and (Test-MilikSendiri (Get-PemilikPort $DbPort))) {
  $env:PGPASSWORD = $DbPass
  $psql = Join-Path $pgBin 'psql.exe'
  $ada = $null
  for ($i = 0; $i -lt 15; $i++) {
    $eap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    $ada = & $psql -h localhost -p $DbPort -U $DbUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName'" 2>&1
    $code = $LASTEXITCODE
    $ErrorActionPreference = $eap
    if ($code -eq 0) { break }
    Start-Sleep 1
  }
  if ($code -ne 0) { Add-Content -Path $log -Value "$ada"; Stop-Gagal 'Tidak bisa terhubung ke PostgreSQL.' }
  if ("$ada".Trim() -ne '1') {
    Clear-Stamps
    Invoke-Wajib 'create database' $psql @('-h', 'localhost', '-p', "$DbPort", '-U', $DbUser, '-d', 'postgres', '-c', "CREATE DATABASE $DbName")
  }
  Remove-Item Env:\PGPASSWORD
}

# ---------------- 5. Prisma: client, migrasi, seed ----------------
Write-Host '[5/6] Menyiapkan database (prisma generate, migrate, seed) ...'
$sidikGen = Get-SidikJari @('prisma\schema.prisma', 'package-lock.json')
if ((Test-PerluUlang 'prisma-generate' $sidikGen) -or $needInstall) {
  Invoke-Wajib 'prisma generate' 'npx.cmd' @('prisma', 'generate')
  Set-Stamp 'prisma-generate' $sidikGen
}
# migrate deploy (~15 detik) hanya bila ada migrasi baru; stamp dihapus otomatis saat database baru dibuat.
$sidikMigrasi = Get-SidikJari @('prisma\migrations', 'prisma\schema.prisma')
if (Test-PerluUlang 'prisma-migrate' $sidikMigrasi) {
  Invoke-Wajib 'prisma migrate deploy' 'npx.cmd' @('prisma', 'migrate', 'deploy')
  Set-Stamp 'prisma-migrate' $sidikMigrasi
}
$sidikSeed = Get-SidikJari @('prisma')
if (Test-PerluUlang 'prisma-seed' $sidikSeed) {
  Invoke-Wajib 'prisma db seed' 'npx.cmd' @('prisma', 'db', 'seed')
  Set-Stamp 'prisma-seed' $sidikSeed
}

# Materi tidak fatal: aplikasi tetap jalan dengan materi yang sudah ada.
$sidikMateri = Get-SidikJari @('content', 'scripts\content')
if (Test-PerluUlang 'content-import' $sidikMateri) {
  Write-Host '      Memuat dan menerbitkan materi pelajaran ...'
  $code = Invoke-Langkah 'content:import:publish' 'npm.cmd' @('run', 'content:import:publish')
  if ($code -ne 0) {
    Write-Host '[!] Materi baru GAGAL dimuat - aplikasi tetap dijalankan dengan materi yang sudah ada.' -ForegroundColor Yellow
    Write-Host '    Detail ada di storage\logs\launcher.log (cari "content:import").'
  } else {
    Set-Stamp 'content-import' $sidikMateri
    Write-Host '      Materi siap.'
  }
} else {
  Write-Host '      Materi tidak berubah - dilewati.'
}

# ---------------- 5b. Build produksi (bila kode berubah) ----------------
$next = Join-Path $root 'node_modules\.bin\next.cmd'
if (-not $Dev) {
  $sidikBuild = Get-SidikJari $buildMasukan
  $adaBuild = Test-Path (Join-Path $root '.next\BUILD_ID')
  if ($BuildUlang -or -not $adaBuild -or (Test-PerluUlang 'next-build' $sidikBuild)) {
    Write-Host '      Membangun versi produksi (next build) - 1-3 menit, hanya bila kode berubah ...'
    $ok = $false
    # `next build` kadang berhenti sekali karena pengingat keamanan Next.js
    # (SecurityFatalError); percobaan berikutnya berhasil - jadi coba ulang.
    for ($coba = 1; $coba -le 3 -and -not $ok; $coba++) {
      $code = Invoke-Langkah "next build (percobaan $coba)" $next @('build')
      if ($code -eq 0) { $ok = $true }
    }
    if (-not $ok) { Stop-Gagal 'Build produksi gagal. Coba jalankan dengan opsi -Dev, atau lihat log.' }
    Set-Stamp 'next-build' $sidikBuild
    Write-Host '      Build produksi selesai.'
  } else {
    Write-Host '      Build produksi masih terbaru - dilewati.'
  }
}

if ($TanpaServer) { Write-Host '[i] -TanpaServer: persiapan selesai, server tidak dijalankan.'; exit 0 }

# ---------------- 6. Server + buka browser saat siap ----------------
$mode = if ($Dev) { 'PENGEMBANGAN (next dev)' } else { 'PRODUKSI (next start)' }
Write-Host "[6/6] Menjalankan server di $AppUrl - mode $mode" -ForegroundColor Green
Write-Host '       Browser akan terbuka otomatis. Tutup jendela ini untuk menghentikan aplikasi.'
if ($Dev) { Write-Host '       Jika muncul pertanyaan upgrade Next.js, pilih "Skip" atau "Dismiss".' }
Write-Host ''
$poll = "for(`$i=0;`$i -lt 150;`$i++){try{Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 '$AppUrl/login' | Out-Null; Start-Process '$AppUrl'; break}catch{Start-Sleep 2}}"
Start-Process powershell.exe -WindowStyle Hidden -ArgumentList '-NoProfile', '-Command', $poll

if ($Dev) { & $next dev -p $AppPort } else { & $next start -p $AppPort }

Write-Host ''
Write-Host ' Server berhenti.'
Read-Host 'Tekan Enter untuk menutup'
