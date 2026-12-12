@echo off
rem Klik dua kali untuk menjalankan Success IELTS (database + server + buka browser).
rem Semua logika ada di scripts\jalankan-aplikasi.ps1
title Success IELTS
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\jalankan-aplikasi.ps1" %*
