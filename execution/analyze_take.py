"""Analiza una toma de voz contra la línea de tiempo: recortes, nivel y desfase por frase.

Uso: python analyze_take.py <episodio> <lang> <toma.wav>
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

from paths import EPIS as ROOT
SR = 48000


def load(p):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768


def main():
    ep, lang, take = sys.argv[1], sys.argv[2], sys.argv[3]
    x = load(take)
    tl = json.loads((ROOT / ep / "build" / lang / "timeline.json").read_text(encoding="utf-8"))
    clipped = int(np.sum(np.abs(x) > 0.99))
    print(f"duración {len(x) / SR:.2f} s · muestras recortadas {clipped} ({clipped / len(x) * 100:.4f} %)")
    hop = int(0.01 * SR)
    env = np.sqrt(np.convolve(x[: len(x) // hop * hop].reshape(-1, hop).mean(axis=1) ** 0, [1], "same") * 0 + (x[: len(x) // hop * hop].reshape(-1, hop) ** 2).mean(axis=1))
    db = 20 * np.log10(env + 1e-9)
    floor = np.percentile(db, 10)
    thr = floor + 18
    print(f"ruido de fondo ≈ {floor:.1f} dB · umbral de voz {thr:.1f} dB")
    lags = []
    for s in tl["scenes"]:
        for snt in s["sentences"]:
            a, b = int((snt["start"] - 1.0) * 100), int((snt["start"] + 1.5) * 100)
            seg = db[max(0, a):b]
            hit = np.nonzero(seg > thr)[0]
            if len(hit):
                lags.append((max(0, a) + hit[0]) / 100 - snt["start"])
    lags = np.array(lags)
    print(f"frases analizadas {len(lags)} · desfase mediano {np.median(lags):+.3f} s · p25 {np.percentile(lags, 25):+.3f} · p75 {np.percentile(lags, 75):+.3f}")
    print("primeras:", " ".join(f"{v:+.2f}" for v in lags[:12]))
    print("últimas:", " ".join(f"{v:+.2f}" for v in lags[-12:]))


if __name__ == "__main__":
    main()
