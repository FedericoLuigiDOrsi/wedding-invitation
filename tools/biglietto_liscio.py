"""Variante liscia del biglietto della busta (F02 rifinitura): toglie le tre righe del modulo e porta la carta al colore della home.

Uso: python3 tools/biglietto_liscio.py   (legge public/busta/biglietto.webp, scrive public/busta/biglietto-liscio.webp)
Nessuna immagine generata: le righe si riempiono interpolando la carta sopra e sotto, con la grana presa da una fascia pulita vicina.
Il tono della carta si porta a --color-paper (#fbf8f3) così la lettera a tutto schermo non stacca dalla home."""
import numpy as np
from PIL import Image, ImageFilter

SRC, DST = 'public/busta/biglietto.webp', 'public/busta/biglietto-liscio.webp'
PAPER = np.array([0xfb, 0xf8, 0xf3], dtype=np.float64)
GRAIN = 0.4  # quanta grana originale resta (1 = tutta)

img = Image.open(SRC).convert('RGBA')
rgb = np.asarray(img, dtype=np.float64)[..., :3]
alpha = np.asarray(img)[..., 3]
h, w, _ = rgb.shape
lum = rgb @ np.array([0.299, 0.587, 0.114])
inner = np.zeros((h, w), bool); inner[30:h - 30, 30:w - 30] = True

# righe = pixel nettamente più scuri della carta attorno (mediana di colonna nella fascia), solo nell'interno
smooth = np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.MedianFilter(9)), dtype=np.float64)
mask = inner & (lum < smooth - 6)
mask = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
mask &= inner

out = rgb.copy()
for x in range(w):
    rows = np.where(mask[:, x])[0]
    if not len(rows):
        continue
    ok = np.where(~mask[:, x])[0]
    for c in range(3):
        out[rows, x, c] = np.interp(rows, ok, rgb[ok, x, c])

# la grana: stessa fascia, spostata su una zona pulita (via dalle righe)
base = np.asarray(Image.fromarray(out.astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), dtype=np.float64)
grain = out - base
donor = np.roll(grain, 37, axis=0)
out = np.where(mask[..., None], base + donor, out)

# tono: la carta di mezzo (mediana) diventa --color-paper, la grana si attenua
core = inner & ~mask
median = np.median(out[core], axis=0)
base = np.asarray(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), dtype=np.float64)
out = base - median + PAPER + (out - base) * GRAIN
out = np.where(alpha[..., None] > 0, out, rgb)  # i bordi trasparenti non si toccano

res = np.dstack([np.clip(out, 0, 255).astype(np.uint8), alpha])
Image.fromarray(res).save(DST, 'WEBP', quality=88, method=6)
print('scritto', DST, 'righe tolte:', int(mask.sum()), 'px')
