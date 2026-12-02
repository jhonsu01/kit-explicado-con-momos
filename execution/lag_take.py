"""Desfase de una toma respecto a la voz guía, por tramos, usando correlación de envolventes.

Uso: python lag_take.py <episodio> <lang> <toma.wav>
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

from paths import EPIS as ROOT
SR = 16000
HOP = 160  # 10 ms


def env(p):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-af", "highpass=f=120", "-f", "s16le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768
    n = len(x) // HOP
    e = np.sqrt((x[: n * HOP].reshape(n, HOP) ** 2).mean(axis=1))
    e = np.log10(e + 1e-4)
    return (e - e.mean()) / (e.std() + 1e-9)


def main():
    ep, lang, take = sys.argv[1], sys.argv[2], sys.argv[3]
    g = env(ROOT / ep / "build" / lang / "voice.wav")
    v = env(take)
    n = min(len(g), len(v))
    win, maxlag = 3000, 300  # tramos de 30 s, búsqueda ±3 s
    rows = []
    for a in range(0, n - win - maxlag, win):
        ref = g[a:a + win]
        best, bl = -1, 0
        for lag in range(-maxlag, maxlag + 1, 2):
            b = a + lag
            if b < 0 or b + win > len(v):
                continue
            c = float(np.dot(ref, v[b:b + win]) / win)
            if c > best:
                best, bl = c, lag
        rows.append((a / 100, bl / 100, best))
    for t, lag, c in rows:
        print(f"{int(t // 60)}:{t % 60:04.1f}  desfase {lag:+.2f} s  correlación {c:.2f}")
    good = [lag for _, lag, c in rows if c > 0.3]
    if good:
        print(f"mediana (correlación > 0,3): {np.median(good):+.2f} s en {len(good)} de {len(rows)} tramos")


if __name__ == "__main__":
    main()
