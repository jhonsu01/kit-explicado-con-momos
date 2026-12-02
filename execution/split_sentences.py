"""Divide el guion en frases por idioma para la voz guía y el teleprompter.

Uso: python split_sentences.py <episodio>   (p. ej. ep01_trampa_ia)
Escribe tts/projects/<ep>_<lang>/scenes.json (una entrada por frase)
y <episodio>/sentences.json con escena, número de frase y texto.
"""
import json
import re
import sys
from pathlib import Path

from paths import EPIS as ROOT, TTS_PROJECTS as PHONON


def nxt_is_space(text, i):
    return i + 1 >= len(text) or text[i + 1] == " "


def split(text):
    text = re.sub(r"\s*\[F\d+\]", "", text).strip()
    parts, buf, depth = [], "", 0
    for i, ch in enumerate(text):
        buf += ch
        if ch == '"':
            depth = 0 if depth else 1
            if depth == 0 and buf.rstrip()[-2:-1] in ".?!," and nxt_is_space(text, i):
                if buf.rstrip()[-2:-1] != ",":
                    parts.append(buf.strip())
                    buf = ""
            continue
        if ch in "«“":
            depth += 1
        elif ch in "»”":
            depth = max(0, depth - 1)
        nxt = text[i + 1] if i + 1 < len(text) else " "
        if ch in ".?!" and depth == 0 and nxt == " ":
            parts.append(buf.strip())
            buf = ""
        elif ch in "»”" and depth == 0 and buf.rstrip()[-2:-1] in ".?!" and nxt == " ":
            parts.append(buf.strip())
            buf = ""
    if buf.strip():
        parts.append(buf.strip())
    return parts


def main():
    ep = sys.argv[1]
    script = (ROOT / ep / "guion.md").read_text(encoding="utf-8")
    scenes = []
    for block in re.split(r"\n## Escena ", "\n" + script.split("\n## Propuesta")[0])[1:]:
        m = re.match(r"(\d+)\. ", block)
        es = re.search(r"\*\*ES:\*\* (.*?)\n", block + "\n")
        en = re.search(r"\*\*EN:\*\* (.*?)\n", block + "\n")
        if m and es:
            scenes.append((m.group(1), es.group(1), en.group(1) if en else None))
    assert len(scenes) >= 3, len(scenes)
    out = {"es": [], "en": []}
    for number, es, en in scenes:
        for lang, text in (("es", es), ("en", en)):
            if not text:
                continue
            for k, sentence in enumerate(split(text), 1):
                out[lang].append({"scene": int(number), "k": k, "text": sentence})
    for lang, rows in out.items():
        if not rows:
            continue
        project = PHONON / f"{ep}_{lang}"
        project.mkdir(parents=True, exist_ok=True)
        entries = [{"n": i + 1, lang: r["text"]} for i, r in enumerate(rows)]
        (project / "scenes.json").write_text(json.dumps(entries, ensure_ascii=False, indent=1), encoding="utf-8")
        print(lang, len(rows), "frases")
    (ROOT / ep / "sentences.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
