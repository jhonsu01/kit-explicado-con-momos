"""Une la voz guía frase por frase y escribe la línea de tiempo exacta por idioma.

Uso: python build_timeline.py <episodio> [pausa_frase] [pausa_escena]
Salidas en <episodio>/build/<lang>/: voice.wav (48 kHz mono) y timeline.json
(escenas con inicio/fin y frases con inicio/fin en segundos del video).
"""
import json
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

from paths import EPIS as ROOT, TTS_PROJECTS as PHONON
SR = 48000
LEAD, TAIL = 1.0, 3.0


TEMPO = 0.85  # voz guía más lenta: ritmo cómodo para leer en voz alta


def read_wav(p):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-af", f"atempo={TEMPO}", "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    raw = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0
    # recorta silencios del borde para que el teleprompter marque el inicio real de la voz
    idx = np.nonzero(np.abs(raw) > 0.01)[0]
    if len(idx):
        raw = raw[max(0, idx[0] - int(0.03 * SR)): idx[-1] + int(0.08 * SR)]
    return raw


def main():
    ep = sys.argv[1]
    gap_s = float(sys.argv[2]) if len(sys.argv) > 2 else 0.85
    gap_scene = float(sys.argv[3]) if len(sys.argv) > 3 else 2.4
    sentences = json.loads((ROOT / ep / "sentences.json").read_text(encoding="utf-8"))
    for lang in [l for l in ("es", "en") if sentences.get(l)]:
        rows = sentences[lang]
        out = ROOT / ep / "build" / lang
        out.mkdir(parents=True, exist_ok=True)
        chunks, t, scenes, prev_scene = [np.zeros(int(LEAD * SR))], LEAD, [], None
        for i, r in enumerate(rows):
            audio = read_wav(PHONON / f"{ep}_{lang}" / "out" / lang / f"scene_{i + 1:02d}.wav")
            if prev_scene is not None:
                gap = gap_scene if r["scene"] != prev_scene else gap_s
                chunks.append(np.zeros(int(gap * SR)))
                t += gap
            if r["scene"] != prev_scene:
                if scenes:
                    scenes[-1]["end"] = round(t - gap_scene / 2, 3)
                scenes.append({"n": r["scene"], "start": round(t - (gap_scene / 2 if scenes else LEAD), 3), "sentences": []})
            dur = len(audio) / SR
            scenes[-1]["sentences"].append({"k": r["k"], "start": round(t, 3), "end": round(t + dur, 3), "text": r["text"]})
            chunks.append(audio)
            t += dur
            prev_scene = r["scene"]
        chunks.append(np.zeros(int(TAIL * SR)))
        t += TAIL
        scenes[-1]["end"] = round(t, 3)
        voice = np.concatenate(chunks)
        voice = voice / max(1e-6, np.abs(voice).max()) * 0.9
        with wave.open(str(out / "voice.wav"), "wb") as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
            w.writeframes((voice * 32767).astype(np.int16).tobytes())
        total = len(voice) / SR
        (out / "timeline.json").write_text(json.dumps({"lang": lang, "total": round(total, 3), "scenes": scenes}, ensure_ascii=False, indent=1), encoding="utf-8")
        print(lang, f"{int(total // 60)}:{total % 60:05.2f}", "escenas:", " ".join(f"{s['n']}={s['end'] - s['start']:.0f}s" for s in scenes))


if __name__ == "__main__":
    main()
