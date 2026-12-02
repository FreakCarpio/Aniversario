"""Prepara las dos copias locales de cada entrada del catÃ¡logo (Python + Pillow)."""
import json
import re
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
source = (root / "Nosotros-img").resolve()
directory = root / "media-private" / "fragmentos"
catalog = json.loads((directory / "catalogo.json").read_text(encoding="utf-8"))
for photo in catalog["photos"]:
    if not re.fullmatch(r"f\d{3,6}", photo["image"]):
        raise ValueError("Identificador de imagen inválido")
    original = (source / photo["source"]).resolve()
    if not original.is_relative_to(source):
        raise ValueError("La imagen debe estar dentro de Nosotros-img")
    with Image.open(original) as opened:
        opened.draft("RGB", (1600, 1600))
        upright = ImageOps.exif_transpose(opened).convert("RGB")
        for width in (640, 1440):
            target_width = min(width, photo["width"], upright.width)
            target = upright.resize((target_width, round(target_width * upright.height / upright.width)), Image.Resampling.LANCZOS)
            target.save(directory / f'{photo["image"]}-{width}.webp', quality=81, method=3)
print(f'{len(catalog["photos"])} fotografÃ­as procesadas')
