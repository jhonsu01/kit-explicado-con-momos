#!/usr/bin/env bash
# Instalación en macOS o Linux. Uso (desde la carpeta del kit): bash setup/setup.sh
set -u
cd "$(dirname "$0")/.."

need() {
  if command -v "$1" >/dev/null 2>&1; then echo "$1 ya está instalado."; else echo "FALTA $1: $2"; fi
}
need node "instala Node.js 20+ (https://nodejs.org o brew install node)"
need python3 "instala Python 3.11+ (brew install python o sudo apt install python3 python3-pip)"
need ffmpeg "brew install ffmpeg | sudo apt install ffmpeg"
need docker "instala Docker Desktop (Mac) o docker.io (Linux) y ábrelo"

npm install
python3 -m pip install -r requirements.txt
python3 setup/fonts.py
python3 setup/check.py
