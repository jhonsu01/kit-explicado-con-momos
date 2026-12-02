"""Rutas y configuración compartidas por todos los scripts del kit."""
import json
import sys
from pathlib import Path

# Consola en UTF-8 (en Windows evita que las tildes salgan como «�»).
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

KIT = Path(__file__).resolve().parents[1]          # raíz del repositorio
EPIS = KIT / "episodios"                            # un episodio por carpeta
TTS_PROJECTS = KIT / "tts" / "projects"             # frases por idioma para la voz guía
CONFIG = json.loads((KIT / "config.json").read_text(encoding="utf-8"))
HANDLE = CONFIG.get("handle", "@tu_canal")
