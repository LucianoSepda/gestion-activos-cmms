"""Genera los íconos de la app de escritorio desde el escudo oficial (sin redibujarlo).

Uso (desarrollo): .venv/bin/python -I herramientas/generar_iconos.py
Requiere Pillow. En macOS, iconutil (incluido en Xcode) crea build/icon.icns.
Recorta el blasón (x 320–761, y 207–648 del JPG de 1080 px), igual que la barra lateral.
"""
import os
import subprocess
import tempfile

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "public", "brand", "escudo-usm.jpg")
OUT = os.path.join(ROOT, "build")

img = Image.open(SRC).convert("RGB")
crop = img.crop((320, 207, 761, 648))  # 441 × 441, solo el blasón
side = int(crop.width * 1.12)  # margen blanco alrededor
canvas = Image.new("RGB", (side, side), (255, 255, 255))
canvas.paste(crop, ((side - crop.width) // 2, (side - crop.height) // 2))
big = canvas.resize((1024, 1024), Image.LANCZOS)
os.makedirs(OUT, exist_ok=True)
big.save(os.path.join(OUT, "icon.png"))
big.save(os.path.join(OUT, "icon.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
with tempfile.TemporaryDirectory() as tmp:
    iconset = os.path.join(tmp, "icon.iconset")
    os.makedirs(iconset)
    for s in (16, 32, 128, 256, 512):
        big.resize((s, s), Image.LANCZOS).save(os.path.join(iconset, f"icon_{s}x{s}.png"))
        big.resize((s * 2, s * 2), Image.LANCZOS).save(os.path.join(iconset, f"icon_{s}x{s}@2x.png"))
    subprocess.run(["iconutil", "-c", "icns", iconset, "-o", os.path.join(OUT, "icon.icns")], check=True)
print("build/icon.png, build/icon.ico, build/icon.icns")
