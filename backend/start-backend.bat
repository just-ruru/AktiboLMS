@echo off
:: start-backend.bat
:: Double-click this (or run from any terminal) to start the AktiboLMS backend.
:: Generates/loads the JWT secret once, then starts Spring Boot on port 8080.

cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-backend.ps1"
