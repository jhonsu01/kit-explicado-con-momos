"""Textos de publicación para YouTube a partir de meta.json y la línea de tiempo.

Uso: python execution/publicacion.py <episodio>
Escribe <episodio>/output/publicacion_<lang>.txt con título, descripción (con capítulos) y etiquetas.

meta.json (campos que usa):
  "title": título sin el sufijo ", explicado con momos"
  "descripcion": párrafo de entrada
  "aviso": línea de aviso (opcional)
  "capitulos": ["Nombre escena 1", ...]  (uno por escena, en orden)
  "fuentes_url": enlace a tus fuentes (opcional)
  "pregunta": pregunta para los comentarios
  "hashtags": "#Uno #Dos"
  "tags": ["etiqueta", ...]
"""
import json
import sys

from paths import EPIS


def mmss(s):
    s = int(s)
    return f"{s // 60}:{s % 60:02d}"


def main():
    ep = sys.argv[1]
    d = EPIS / ep
    meta = json.loads((d / "meta.json").read_text(encoding="utf-8"))
    (d / "output").mkdir(exist_ok=True)
    for lang in ("es", "en"):
        tl_p = d / "build" / lang / "timeline.json"
        if not tl_p.exists():
            continue
        tl = json.loads(tl_p.read_text(encoding="utf-8"))
        title = meta["title"] + meta.get("sufijo", ", explicado con momos")
        starts = [0] + [s["start"] for s in tl["scenes"][1:]]
        caps = meta.get("capitulos") or [f"Parte {i + 1}" for i in range(len(starts))]
        chapters = "\n".join(f"{mmss(st)} {name}" for st, name in zip(starts, caps))
        parts = [meta.get("descripcion", ""), meta.get("aviso", ""), "Capítulos\n" + chapters]
        if meta.get("fuentes_url"):
            parts.append(f"Fuentes para verificar cada dato: {meta['fuentes_url']}")
        parts += [meta.get("pregunta", ""), meta.get("hashtags", "")]
        desc = "\n\n".join(p for p in parts if p)
        assert len(title) <= 100, f"El título tiene {len(title)} caracteres (máximo 100)"
        assert len(desc) < 5000 and "<" not in desc and ">" not in desc, "Descripción demasiado larga o con < >"
        tags = meta.get("tags", [])
        out = d / "output" / f"publicacion_{lang}.txt"
        out.write_text(f"TITULO:\n{title}\n\nDESCRIPCION:\n{desc}\n\nETIQUETAS:\n{', '.join(tags)}\n", encoding="utf-8")
        print(out, f"título {len(title)} caracteres, descripción {len(desc)}")


if __name__ == "__main__":
    main()
