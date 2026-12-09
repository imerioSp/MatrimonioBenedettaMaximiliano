#!/usr/bin/env python3
"""Ritaglia il disegno della chiesa dalla foto del brief e genera logo e favicon.

Uso: python3 tools/make-logo.py <foto.jpg>
Richiede Pillow e numpy. Scrive in assets/img/.
Il ritaglio tiene solo l'acquerello (niente pennelli, tavolozza, ombre): la carta
attorno al disegno diventa trasparente con un bordo morbido.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

src = Path(sys.argv[1] if len(sys.argv) > 1 else "brief/stile-e-logo-acquerello.jpg")
out = Path(__file__).resolve().parents[1] / "assets" / "img"
out.mkdir(parents=True, exist_ok=True)

im = Image.open(src).convert("RGB")
# Riquadro dell'acquerello dentro il foglio (coordinate sulla foto 1536x2048)
BOX = (345, 1028, 1292, 1735)
art = im.crop(BOX)
a = np.asarray(art).astype(np.float32)

# Colore della carta: mediana di una fascia di foglio bianco sotto il disegno
paper = np.median(a[-30:, 40:-40].reshape(-1, 3), axis=0)
dist = np.sqrt(((a - paper) ** 2).sum(axis=2))
alpha = np.clip((dist - 14) / 26, 0, 1)

m = Image.fromarray((alpha * 255).astype(np.uint8))
# chiude i buchi (cielo molto chiaro) e ammorbidisce il bordo
m = m.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15))
m = m.filter(ImageFilter.GaussianBlur(5))
mm = np.asarray(m).astype(np.float32) / 255
mm = np.clip((mm - 0.25) / 0.5, 0, 1)

# Sfuma i quattro lati per un bordo da acquerello
h, w = mm.shape
yy, xx = np.mgrid[0:h, 0:w]
edge = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]).astype(np.float32)
# bordo irregolare: la distanza dal lato è disturbata da un rumore morbido
rng = np.random.default_rng(7)
noise = Image.fromarray((rng.random((h // 24 + 2, w // 24 + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
noise = np.asarray(noise.filter(ImageFilter.GaussianBlur(6))).astype(np.float32) / 255
mm *= np.clip((edge - 4 - noise * 26) / 14, 0, 1)

rgba = np.dstack([a, mm * 255]).astype(np.uint8)
logo = Image.fromarray(rgba, "RGBA")
bbox = logo.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
logo = logo.crop(bbox)
print("ritaglio", logo.size)

# Master ad alta risoluzione fuori dal sito (opzionale: secondo argomento)
if len(sys.argv) > 2:
    Path(sys.argv[2]).parent.mkdir(parents=True, exist_ok=True)
    logo.save(sys.argv[2], optimize=True)

web = logo.copy()
web.thumbnail((640, 640), Image.LANCZOS)
web.save(out / "logo-bm.webp", quality=82, method=6)
# Fallback PNG leggero (palette a 256 colori con trasparenza)
png = logo.copy()
png.thumbnail((480, 480), Image.LANCZOS)
png.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(out / "logo-bm.png", optimize=True)

# Favicon: quadrato avorio con la chiesa centrata (alla scala piccola la
# trasparenza si legge male sulle schede scure)
def square(size, pad=0.06):
    canvas = Image.new("RGBA", (size, size), (250, 246, 236, 255))
    inner = int(size * (1 - 2 * pad))
    t = logo.copy()
    t.thumbnail((inner, inner), Image.LANCZOS)
    canvas.alpha_composite(t, ((size - t.width) // 2, (size - t.height) // 2))
    return canvas

square(180).convert("RGB").save(out / "apple-touch-icon.png", optimize=True)
square(32).convert("RGB").save(out / "favicon-32.png", optimize=True)
square(48).save(out / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
print("ok")
