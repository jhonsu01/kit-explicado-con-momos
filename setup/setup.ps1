# Instalación en Windows. Uso (desde la carpeta del kit):
#   powershell -ExecutionPolicy Bypass -File setup\setup.ps1
$ErrorActionPreference = 'Continue'
Set-Location (Split-Path $PSScriptRoot -Parent)

function Need($cmd, $id) {
  if (Get-Command $cmd -ErrorAction SilentlyContinue) { Write-Host "$cmd ya está instalado." }
  else {
    Write-Host "Falta $cmd. Instalando con winget ($id)..."
    winget install --id $id -e --accept-source-agreements --accept-package-agreements
  }
}

Need node OpenJS.NodeJS.LTS
Need python Python.Python.3.12
Need ffmpeg Gyan.FFmpeg
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Host "Docker Desktop no está instalado. Instálalo (winget install Docker.DockerDesktop) y ábrelo una vez."
}
Write-Host "Si acabas de instalar algo, cierra y vuelve a abrir la terminal para que se actualice el PATH."

npm install
python -m pip install -r requirements.txt
python setup\fonts.py
python setup\check.py
