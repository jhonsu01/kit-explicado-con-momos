"""Limpia la voz grabada por el usuario y monta el video final con su voz.

Uso: python final_voice.py <episodio> <lang> <toma.wav> <desfase_s> <salida.mp4>
desfase_s > 0 adelanta la voz (el usuario empezó tarde).
"""
import json
import subprocess
import sys
from pathlib import Path

from paths import EPIS as ROOT, HANDLE


def ff(*a):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *a], check=True)


def loudnorm_filter(src, target=-14):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-af", f"loudnorm=I={target}:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    return (f"loudnorm=I={target}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def main():
    ep, lang, take, lag, out = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), sys.argv[5]
    b = ROOT / ep / "build" / lang
    clean = b / "voz_usuario_limpia.wav"
    chain = ",".join([
        f"atrim=start={lag},asetpts=PTS-STARTPTS",
        "highpass=f=80", "lowpass=f=15000",
        "adeclip=window=55:threshold=8",
        "adeclick=window=55:overlap=75:threshold=4",
        "afftdn=nf=-50:nr=10:tn=1",
        "equalizer=f=250:t=q:w=1.2:g=-2.5",
        "equalizer=f=3200:t=q:w=1.4:g=2.5",
        "deesser=i=0.35:m=0.5:f=0.5",
        "acompressor=threshold=-22dB:ratio=3:attack=6:release=90:makeup=2",
        "alimiter=limit=0.89:level=false",
    ])
    ff("-i", take, "-af", chain, "-ar", "48000", "-ac", "1", str(clean))
    mix = b / "mix_usuario.wav"
    # voz limpia + música/efectos (mismo nivel que la versión muda)
    ff("-i", str(clean), "-i", str(b / "bed.wav"), "-filter_complex",
       "[0:a]volume=0dB[v];[1:a]volume=5.5dB[m];[v][m]amix=inputs=2:normalize=0:duration=longest[o]", "-map", "[o]", "-ar", "48000", str(mix))
    meta = ["-metadata", f"artist={HANDLE}", "-metadata", f"copyright=© {HANDLE}"]
    ff("-i", str(b / "video_only.mp4"), "-i", str(mix), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", loudnorm_filter(mix),
       "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", *meta, out)
    print("listo", out)


if __name__ == "__main__":
    main()
