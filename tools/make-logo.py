#!/usr/bin/env python3
"""Genera logo, favicon e anteprima social dall'acquerello del sito.

Uso: python3 tools/make-logo.py acquerello.jpg [master.png]
Richiede Pillow e numpy. Scrive in assets/img/.

L'immagine in ingresso è già l'opera su carta: il foglio attorno al disegno
diventa trasparente con un bordo morbido, così il logo si posa su qualsiasi
sfondo del tema senza rettangoli bianchi.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

src = Path(sys.argv[1] if len(sys.argv) > 1 else "acquerello.jpg")
out = Path(__file__).resolve().parents[1] / "assets" / "img"
out.mkdir(parents=True, exist_ok=True)

im = Image.open(src).convert("RGB")
a = np.asarray(im).astype(np.float32)

# Colore della carta: mediana del bordo dell'immagine
frame = np.concatenate([
    a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3),
    a[:, :20].reshape(-1, 3), a[:, -20:].reshape(-1, 3),
])
paper = np.median(frame, axis=0)
dist = np.sqrt(((a - paper) ** 2).sum(axis=2))
alpha = np.clip((dist - 10) / 24, 0, 1)

m = Image.fromarray((alpha * 255).astype(np.uint8))
# chiude i buchi (cielo molto chiaro) e ammorbidisce il bordo
m = m.filter(ImageFilter.MaxFilter(21)).filter(ImageFilter.MinFilter(21))
m = m.filter(ImageFilter.GaussianBlur(8))
mm = np.asarray(m).astype(np.float32) / 255
mm = np.clip((mm - 0.25) / 0.5, 0, 1)

# Sfuma i quattro lati per un bordo da acquerello
h, w = mm.shape
yy, xx = np.mgrid[0:h, 0:w]
edge = np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]).astype(np.float32)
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
web.thumbnail((1280, 1280), Image.LANCZOS)
web.save(out / "logo-bm.webp", quality=82, method=6)
# Fallback PNG leggero (palette a 256 colori con trasparenza)
png = logo.copy()
png.thumbnail((960, 960), Image.LANCZOS)
png.quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(out / "logo-bm.png", optimize=True)

# Favicon: quadrato avorio con la chiesa centrata (alla scala piccola la
# trasparenza si legge male sulle schede scure)
IVORY = (250, 246, 236, 255)

def square(size, pad=0.06):
    canvas = Image.new("RGBA", (size, size), IVORY)
    inner = int(size * (1 - 2 * pad))
    t = logo.copy()
    t.thumbnail((inner, inner), Image.LANCZOS)
    canvas.alpha_composite(t, ((size - t.width) // 2, (size - t.height) // 2))
    return canvas

square(180).convert("RGB").save(out / "apple-touch-icon.png", optimize=True)
square(32).convert("RGB").save(out / "favicon-32.png", optimize=True)
square(48).save(out / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

# Anteprima social 1200x630: opera centrata, nomi e data in basso
W, H = 1200, 630
cover = Image.new("RGB", (W, H), (248, 242, 228))
draw = ImageDraw.Draw(cover)
# lavaggio di cielo in alto, appena accennato
sky = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(sky)
for i in range(160):
    alpha_sky = int(30 * (1 - i / 160))
    sd.rectangle([0, i, W, i], fill=(188, 211, 230, alpha_sky))
cover = Image.alpha_composite(cover.convert("RGBA"), sky).convert("RGB")
draw = ImageDraw.Draw(cover)

art = logo.copy()
art.thumbnail((980, 430), Image.LANCZOS)
cover.paste(art, ((W - art.width) // 2, 24), art)

fonts = Path("/usr/share/fonts/truetype/dejavu")
f_names = ImageFont.truetype(fonts / "DejaVuSerif-Bold.ttf", 64)
f_meta = ImageFont.truetype(fonts / "DejaVuSerif.ttf", 32)

def centered(text, font, y, fill):
    box = draw.textbbox((0, 0), text, font=font)
    draw.text(((W - (box[2] - box[0])) / 2, y), text, font=font, fill=fill)

centered("Benedetta & Maximiliano", f_names, 478, (51, 41, 31))
centered("31 maggio 2027 · Matera", f_meta, 560, (122, 75, 28))
cover.save(out / "og-cover.jpg", quality=86, optimize=True)

print("ok")
