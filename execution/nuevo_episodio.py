"""Crea la carpeta de un episodio nuevo copiando la plantilla del demo.

Uso: python execution/nuevo_episodio.py ep01_mi_tema "Título del video"
Crea episodios/ep01_mi_tema/ con guion.md, scenes.mjs, thumbs.mjs, meta.json y fuentes/README.md listos para editar.
"""
import json
import shutil
import sys

from paths import EPIS


def main():
    ep, title = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "Título del video"
    src, dst = EPIS / "ep00_demo", EPIS / ep
    if dst.exists():
        sys.exit(f"Ya existe {dst}")
    dst.mkdir(parents=True)
    (dst / "fuentes").mkdir()
    for name in ("scenes.mjs", "thumbs.mjs"):
        shutil.copy(src / name, dst / name)
    (dst / "guion.md").write_text(
        f"# {title}, explicado con momos\n\n**Borrador para aprobar.**\n"
        "Personajes: Momo y ... Cada dato lleva su etiqueta `[F#]`, que coincide con `fuentes/README.md`.\n\n---\n\n"
        + "".join(f"## Escena {i}. Nombre de la escena\n\n**ES:** Texto que se narra. Cada frase termina en punto. [F1]\n\n" for i in range(1, 11))
        + "---\n\n## Propuesta de miniaturas (prueba A/B)\n\n- **A:** ...\n- **B:** ...\n",
        encoding="utf-8")
    meta = json.loads((src / "meta.json").read_text(encoding="utf-8"))
    meta.update({"title": title, "slug": ep.split("_", 1)[-1], "capitulos": [f"Escena {i}" for i in range(1, 11)], "golpes": []})
    (dst / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    (dst / "fuentes" / "README.md").write_text(
        f"# Fuentes\n\nFuentes del video *{title}*.\n\n| # | Dato del video | Fuente |\n| --- | --- | --- |\n| F1 | ... | [enlace](https://...) |\n",
        encoding="utf-8")
    print("Creado", dst)
    print("Ahora: escribe guion.md, luego sigue los pasos de GUIA.md (sección «Producir un episodio»).")


if __name__ == "__main__":
    main()
