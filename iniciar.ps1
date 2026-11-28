# MudanzaFlow - Script de inicio automático para PowerShell
$ErrorActionPreference = "Stop"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host ""
    Write-Host "[ERROR] No se encontró Node.js instalado en el sistema." -ForegroundColor Red
    Write-Host "Descarga e instala Node.js LTS desde: https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host ""
    Write-Host "[ERROR] No se encontró npm en el PATH del sistema." -ForegroundColor Red
    exit 1
}

$scriptPath = Join-Path $PSScriptRoot "scripts\start.js"
& node $scriptPath @args
exit $LASTEXITCODE
