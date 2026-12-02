"""Genera la voz guía de un episodio (una pista por frase) con Phonon.

Uso: python tts/voz_guia.py <episodio> [--nativo]
- Por defecto corre dentro de Docker (python:3.12-slim): no instala nada en tu sistema.
- --nativo: usa tu propio Python (antes: pip install ptts).

Licencias de las voces:
- Español (gradium/phonon-40m-es, voz Yael): CC BY-NC 4.0. Pide aceptar sus términos en Hugging Face
  e iniciar sesión (huggingface-cli login). Úsala SOLO como guía para ensayar: el video publicado lleva TU voz.
- Inglés (gradium/phonon-31m-en, voz Preston): Apache-2.0.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
TTS = KIT / "tts"


def hf_token_file():
    home = Path(os.environ.get("HF_HOME", Path.home() / ".cache" / "huggingface"))
    f = home / "token"
    return f if f.exists() else None


def main():
    ep = sys.argv[1]
    native = "--nativo" in sys.argv
    sentences = json.loads((KIT / "episodios" / ep / "sentences.json").read_text(encoding="utf-8"))
    for lang in [l for l in ("es", "en") if sentences.get(l)]:
        project = f"{ep}_{lang}"
        if native:
            env = {**os.environ, "PROJECT_DIR": str(TTS / "projects" / project)}
            tok = hf_token_file()
            if tok and "HF_TOKEN" not in env:
                env["HF_TOKEN"] = tok.read_text().strip()
            r = subprocess.run([sys.executable, str(TTS / "synth.py"), lang, "all"], env=env)
        else:
            cmd = ["docker", "run", "--rm", "--cpus", "4", "--memory", "6g", "--security-opt", "no-new-privileges",
                   "-e", f"PROJECT_DIR=/work/projects/{project}", "-v", f"{TTS.as_posix()}:/work"]
            tok = hf_token_file()
            if tok:
                cmd += ["-v", f"{tok.as_posix()}:/run/hf_token:ro"]
            cmd += ["python:3.12-slim", "bash", "/work/run.sh", lang, "all"]
            r = subprocess.run(cmd)
        print(lang, "listo" if r.returncode == 0 else f"ERROR {r.returncode}")
        if r.returncode:
            return r.returncode
    return 0


if __name__ == "__main__":
    sys.exit(main())
