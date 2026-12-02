"""Música de fondo y efectos propios (sin muestras externas) + mezcla por idioma.

Uso: python make_audio.py <episodio> [musica.wav]
  Con musica.wav usa esa pista (en bucle con fundido) en lugar de la música sintetizada,
  ajustada al mismo nivel RMS que la sintetizada.
Salidas en <episodio>/build/<lang>/:
  bed.wav      música + efectos, con la música bajando donde habla la voz (sirve para la versión muda)
  mix_voz.wav  voz guía + música + efectos
"""
import json
import re
import sys
import wave
from pathlib import Path

import numpy as np

from paths import EPIS as ROOT
SR = 48000
rng = np.random.default_rng(20261115)


def env(n, a=0.005, r=0.3):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / r)


def tone(f, dur, kind="pluck", amp=0.3):
    n = int(dur * SR)
    t = np.arange(n) / SR
    if kind == "pluck":
        x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
        return amp * x * env(n, 0.004, 0.32)
    if kind == "bass":
        return amp * np.sin(2 * np.pi * f * t) * env(n, 0.01, 0.5)
    if kind == "pad":
        x = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 2, 3))
        a = np.minimum(1, t / 0.4) * np.minimum(1, (dur - t) / 0.4)
        return amp * x * a
    raise ValueError(kind)


def music(total):
    bpm, beat = 104, 60 / 104
    chords = [(261.63, 329.63, 392.0), (196.0, 246.94, 293.66), (220.0, 261.63, 329.63), (174.61, 220.0, 261.63)]  # C G Am F
    bar = 4 * beat
    out = np.zeros(int((total + 2) * SR))
    t = 0.0
    k = 0
    while t < total:
        ch = chords[k % 4]
        i0 = int(t * SR)
        pad = tone(ch[0] / 2, bar, "pad", 0.05) + tone(ch[1] / 2, bar, "pad", 0.04)
        out[i0:i0 + len(pad)] += pad[: len(out) - i0]
        for b in range(8):  # corcheas de pluck en arpegio
            f = ch[[0, 1, 2, 1, 0, 2, 1, 2][b]] * (2 if b % 4 == 3 else 1)
            j = int((t + b * beat / 2) * SR)
            p = tone(f, 0.5, "pluck", 0.09 if b % 2 == 0 else 0.06)
            out[j:j + len(p)] += p[: max(0, len(out) - j)]
        for b in (0, 2):
            j = int((t + b * beat) * SR)
            p = tone(ch[0] / 4, 0.7, "bass", 0.16)
            out[j:j + len(p)] += p[: max(0, len(out) - j)]
        for b in range(8):  # hi-hat suave
            j = int((t + b * beat / 2 + beat / 4) * SR)
            n = int(0.05 * SR)
            h = rng.normal(0, 1, n) * env(n, 0.001, 0.015) * 0.025
            h = np.diff(h, prepend=0)
            out[j:j + n] += h[: max(0, len(out) - j)]
        t += bar
        k += 1
    out = out[: int(total * SR)]
    fade = int(3 * SR)
    out[:fade] *= np.linspace(0, 1, fade)
    out[-fade:] *= np.linspace(1, 0, fade)
    return out / max(1e-6, np.abs(out).max()) * 0.5


def sfx_pop():
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    f = 900 - 500 * t / 0.12
    return 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.03)


def sfx_whoosh():
    n = int(0.6 * SR)
    x = rng.normal(0, 1, n)
    a = np.sin(np.linspace(0, np.pi, n)) ** 2
    y = np.convolve(x, np.ones(40) / 40, "same") * a
    return 0.6 * y / np.abs(y).max()


def sfx_thud():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    f = 120 - 60 * t / 0.35
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.08) + 0.3 * rng.normal(0, 1, n) * env(n, 0.001, 0.01)
    return 0.8 * x / np.abs(x).max()


def place(buf, clip, at, gain):
    i = int(at * SR)
    if i < 0 or i >= len(buf):
        return
    m = min(len(clip), len(buf) - i)
    buf[i:i + m] += clip[:m] * gain


def read_mono(p):
    with wave.open(str(p)) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    return x


def write(p, x):
    x = np.clip(x, -1, 1)
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())




def load_track(path):
    import subprocess
    raw = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def loop_to(track, n, xf=3.0):
    """Repite la pista con fundido cruzado hasta n muestras; fundido de entrada y salida."""
    k = int(xf * SR)
    out = np.zeros(n, dtype=np.float32)
    ramp = np.linspace(0, 1, k, dtype=np.float32)
    pos = 0
    while pos < n:
        seg = track.copy()
        if pos:
            seg[:k] *= ramp
        seg[-k:] *= ramp[::-1]
        m = min(len(seg), n - pos)
        out[pos:pos + m] += seg[:m]
        pos += len(seg) - k
    f = int(2.0 * SR)
    out[:f] *= np.linspace(0, 1, f)
    out[-f:] *= np.linspace(1, 0, f)
    return out


def main():
    ep = sys.argv[1]
    track = load_track(sys.argv[2]) if len(sys.argv) > 2 else None
    # frases que llevan un golpe sonoro (meta.json → "golpes": ["palabra", ...])
    meta_p = ROOT / ep / "meta.json"
    words = json.loads(meta_p.read_text(encoding="utf-8")).get("golpes", []) if meta_p.exists() else []
    STAMP = re.compile("|".join(re.escape(w) for w in words), re.I) if words else None
    pop, whoosh, thud = sfx_pop(), sfx_whoosh(), sfx_thud()
    for lang in [l for l in ("es", "en") if (ROOT / ep / "build" / l / "timeline.json").exists()]:
        out = ROOT / ep / "build" / lang
        tl = json.loads((out / "timeline.json").read_text(encoding="utf-8"))
        total = tl["total"]
        voice = read_mono(out / "voice.wav")
        n = int(total * SR)
        voice = np.pad(voice, (0, max(0, n - len(voice))))[:n]
        mus = music(total)
        if track is not None:
            ref = float(np.sqrt(np.mean(mus ** 2)))
            mus = loop_to(track, n)
            mus *= ref / float(np.sqrt(np.mean(mus ** 2)))
        # la música baja (ducking) mientras habla la voz, según la línea de tiempo
        duck = np.ones(n)
        for s in tl["scenes"]:
            for x in s["sentences"]:
                a, b = int((x["start"] - 0.15) * SR), int((x["end"] + 0.25) * SR)
                duck[max(0, a):min(n, b)] = 0.35
        w = int(0.25 * SR)  # media móvil por suma acumulada (rápida)
        c = np.cumsum(np.pad(duck, (w // 2, w - w // 2), mode="edge"))
        duck = (c[w:] - c[:-w]) / w
        duck = duck[:n]
        fx = np.zeros(n)
        for i, s in enumerate(tl["scenes"]):
            if i:
                place(fx, whoosh, s["start"] - 0.3, 0.35)
            for x in s["sentences"][1:]:
                place(fx, pop, x["start"] - 0.05, 0.18)
            for x in s["sentences"]:
                if STAMP and STAMP.search(x["text"]):
                    place(fx, thud, x["start"] + 0.6, 0.45)
        bed = mus * duck * 0.55 + fx
        write(out / "bed.wav", bed)
        write(out / "mix_voz.wav", voice * 0.95 + bed)
        print(lang, "listo", round(total, 1), "s")


if __name__ == "__main__":
    main()
