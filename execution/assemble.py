"""Une escenas y audio en las cuatro versiones, subtítulos y teleprompter.

Uso: python assemble.py <episodio> <slug>
Salida: <episodio>/output/
"""
import html as _html
import json
import subprocess
import sys
from pathlib import Path

from paths import KIT, EPIS as ROOT, HANDLE


def run(*a):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *a], check=True)


def loudnorm_two_pass(src):
    """Filtro loudnorm con las medidas de una primera pasada (−14 LUFS exactos)."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True)
    m = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    return (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


def srt_time(s):
    ms = int(round(s * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main():
    ep = sys.argv[1]
    slug = sys.argv[2] if len(sys.argv) > 2 else json.loads((ROOT / ep / "meta.json").read_text(encoding="utf-8")).get("slug", ep)
    out = ROOT / ep / "output"
    out.mkdir(exist_ok=True)
    names = {"es": ("ES_con_voz", "ES_muda"), "en": ("EN_with_voice", "EN_mute")}
    langs = {}
    for lang in [l for l in ("es", "en") if (ROOT / ep / "build" / l / "timeline.json").exists()]:
        b = ROOT / ep / "build" / lang
        tl = json.loads((b / "timeline.json").read_text(encoding="utf-8"))
        lst = b / "scenes.txt"
        lst.write_text("".join(f"file 'scenes/scene_{s['n']:02d}.mp4'\n" for s in tl["scenes"]), encoding="utf-8")
        run("-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(b / "video_only.mp4"))
        meta = ["-metadata", f"artist={HANDLE}", "-metadata", f"copyright=© {HANDLE}"]
        voz, muda = names[lang]
        run("-i", str(b / "video_only.mp4"), "-i", str(b / "mix_voz.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
            "-af", loudnorm_two_pass(b / "mix_voz.wav"), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", *meta,
            str(out / f"{slug}_{voz}.mp4"))
        run("-i", str(b / "video_only.mp4"), "-i", str(b / "bed.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
            "-af", "volume=5.5dB", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", *meta,
            str(out / f"{slug}_{muda}.mp4"))
        run("-i", str(b / "bed.wav"), "-af", "volume=5.5dB", str(out / f"fondo_musica_efectos_{lang}.wav"))
        run("-i", str(b / "voice.wav"), str(out / f"voz_guia_{lang}.wav"))
        cues = []
        i = 1
        for s in tl["scenes"]:
            for x in s["sentences"]:
                cues.append(f"{i}\n{srt_time(x['start'])} --> {srt_time(x['end'])}\n{x['text']}\n")
                i += 1
        (out / f"{slug}_{lang}.srt").write_text("\n".join(cues), encoding="utf-8")
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(b / "video_only.mp4")], capture_output=True, text=True).stdout)
        print(lang, "video", round(dur, 2), "s · línea de tiempo", tl["total"], "s · diferencia", round(dur - tl["total"], 3))
        langs[lang] = {"label": "Español" if lang == "es" else "English", "video": f"{slug}_{muda}.mp4", "guide": f"voz_guia_{lang}.wav", "timeline": tl}
    tpl = (KIT / "engine" / "teleprompter_template.html").read_text(encoding="utf-8")
    title = json.loads((ROOT / ep / "meta.json").read_text(encoding="utf-8"))["title"]
    # el título va como texto HTML y los datos dentro de <script>: se escapan para que ningún texto del guion rompa la página
    data = json.dumps({"langs": langs}, ensure_ascii=False)
    for ch in ("<", ">", "&", chr(0x2028), chr(0x2029)):
        data = data.replace(ch, "\\u%04x" % ord(ch))
    html = tpl.replace("__TITLE__", _html.escape(title, quote=True)).replace("__DATA__", data)
    (out / "teleprompter.html").write_text(html, encoding="utf-8")
    print("teleprompter listo")


if __name__ == "__main__":
    main()
