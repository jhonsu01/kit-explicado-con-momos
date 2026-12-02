"""Hojas de contacto de los fotogramas de prueba. Uso: python sheet.py <episodio> <lang> <escenas, p. ej. 1,2,3>"""
import sys
from pathlib import Path

from paths import EPIS
from PIL import Image, ImageDraw

ep, lang, which = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
folder = EPIS / ep / "build" / lang / "stills"
for n in which:
    files = sorted(folder.glob(f"s{n}_*.png"))
    first = Image.open(files[0])
    cw = 480
    ch = round(cw * first.height / first.width)
    cols = 3
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (cw + 6), rows * (ch + 6)), (40, 40, 40))
    for i, p in enumerate(files):
        im = Image.open(p).convert("RGB").resize((cw, ch))
        x, y = (i % cols) * (cw + 6) + 3, (i // cols) * (ch + 6) + 3
        sheet.paste(im, (x, y))
        ImageDraw.Draw(sheet).text((x + 6, y + 4), p.stem, fill=(255, 0, 0))
    out = folder / f"sheet_s{n}.jpg"
    sheet.save(out, quality=85)
    print(out)
