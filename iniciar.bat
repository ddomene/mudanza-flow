@echo off
chcp 65001 >nul
setlocal
title MudanzaFlow - Inicio Automatico

where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] No se encontro Node.js instalado en el sistema.
    echo Descarga e instala Node.js LTS desde: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] No se encontro npm en el PATH del sistema.
    echo Reinstala Node.js LTS desde: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

node "%~dp0scripts\start.js" %*
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] MudanzaFlow se detuvo con errores.
    pause
    exit /b %ERRORLEVEL%
)

endlocal
