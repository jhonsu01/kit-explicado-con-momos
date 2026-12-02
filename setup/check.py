"""Revisa que el equipo tenga todo lo necesario. Uso: python setup/check.py  (sale con 0 si todo está bien)."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except (AttributeError, ValueError):
    pass
ok = True


def run(cmd):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        return r.stdout.strip() if r.returncode == 0 else f"ERROR {r.stderr.strip()[:80]}"
    except Exception as e:  # noqa: BLE001
        return f"ERROR {e}"


def item(name, good, detail, fix):
    global ok
    ok &= bool(good)
    print(f"[{'OK' if good else 'FALTA'}] {name}: {detail}" + ("" if good else f"\n        -> {fix}"))


def major(v):
    try:
        return int(v.lstrip("v").split(".")[0])
    except ValueError:
        return 0


item("Python 3.11+", sys.version_info >= (3, 11), sys.version.split()[0], "Instala Python 3.11 o superior desde python.org")
nv = run(["node", "--version"]) if shutil.which("node") else "no encontrado"
item("Node.js 20+", major(nv) >= 20, nv, "Instala Node.js 20 LTS o superior desde nodejs.org")
ff = shutil.which("ffmpeg")
item("ffmpeg", ff, ff or "no encontrado", "Windows: winget install Gyan.FFmpeg | Mac: brew install ffmpeg | Linux: sudo apt install ffmpeg")
info = run(["docker", "info", "--format", "{{.ServerVersion}}"]) if shutil.which("docker") else "no encontrado"
item("Docker (para la voz guía)", info and not info.startswith(("ERROR", "no ")), info,
     "Instala Docker Desktop y ábrelo, o usa la voz guía nativa (python tts/voz_guia.py <ep> --nativo)")
item("Dependencias de Node", (KIT / "node_modules" / "@resvg" / "resvg-js").exists(), "node_modules", "Ejecuta: npm install")
try:
    import numpy  # noqa: F401
    import PIL  # noqa: F401
    item("numpy y pillow", True, "instalados", "")
except ImportError:
    item("numpy y pillow", False, "faltan", "Ejecuta: pip install -r requirements.txt")
fonts = sorted(p.name for p in (KIT / "fonts").glob("*.ttf"))
item("Fuentes", len(fonts) >= 3, ", ".join(fonts) or "ninguna", "Ejecuta: python setup/fonts.py")
cfg = json.loads((KIT / "config.json").read_text(encoding="utf-8"))
item("config.json -> handle", cfg.get("handle") not in (None, "", "@tu_canal"), cfg.get("handle"),
     "Pon tu @ de YouTube en config.json (es la marca de agua)")
print("\nTodo listo." if ok else "\nFaltan cosas: corrígelas y vuelve a ejecutar python setup/check.py")
sys.exit(0 if ok else 1)
