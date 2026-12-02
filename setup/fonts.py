"""Descarga las fuentes libres (SIL Open Font License) que usa el motor en fonts/."""
import sys
import urllib.request
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
BASE = "https://raw.githubusercontent.com/google/fonts/main/ofl/"
FONTS = {
    "BebasNeue-Regular.ttf": "bebasneue/BebasNeue-Regular.ttf",
    "PatrickHand-Regular.ttf": "patrickhand/PatrickHand-Regular.ttf",
    "ArchivoBlack-Regular.ttf": "archivoblack/ArchivoBlack-Regular.ttf",
}


def main():
    out = KIT / "fonts"
    out.mkdir(exist_ok=True)
    for name, rel in FONTS.items():
        dest = out / name
        if dest.exists() and dest.stat().st_size > 10_000:
            print("ya está", name)
            continue
        urllib.request.urlretrieve(BASE + rel, dest)
        print("descargada", name, dest.stat().st_size, "bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
