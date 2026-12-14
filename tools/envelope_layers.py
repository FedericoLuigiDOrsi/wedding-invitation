#!/usr/bin/env python3 -I
"""F17: scompone la tavola della busta ad acquerello (assets/ref/form/F17-busta-tavola.webp, quattro pezzi su fondo bianco)
in livelli su trasparente per la chiusura a busta del modulo RSVP, e ritaglia il timbro «Invia» (F17-timbro-grana.webp).
Livelli in public/busta/: dorso (corpo della busta aperta), patta-aperta (già capovolta: CSS la rovescia con rotateX(180deg)),
biglietto, tasca (parte davanti, sopra il biglietto), patta (patta chiusa, a V), chiusa (busta chiusa intera), timbro.
Misure (pixel della tavola 1448x1086): corpo aperta x46..693 y285..655, patta aperta y16..285; chiusa x759..1411 y271..655,
punta della patta y553; biglietto x782..1390 y717..1039. Uso: python3 -I tools/envelope_layers.py"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import importlib.util

src_code = open('tools/cutout_opaque.py').read().split('def main()')[0]
ns = {}; exec(src_code, ns); cutout = ns['cutout']

OUT = Path('public/busta'); OUT.mkdir(parents=True, exist_ok=True)
WIDTH = 560                               # larghezza di uscita del corpo busta (in pixel)
X0, X1, BODY_TOP, BODY_BOTTOM, FLAP_TOP = 46, 693, 285, 655, 16
CX0, CX1, CTOP, CBOTTOM, CTIP = 759, 1411, 271, 655, 553
KX0, KX1, KY0, KY1 = 782, 1390, 717, 1039
S = WIDTH / (X1 - X0)
BODY_H = BODY_BOTTOM - BODY_TOP

sheet = Image.open('assets/ref/form/F17-busta-tavola.webp').convert('RGB')
rgba = cutout(sheet, tol=22)
alpha = rgba.getchannel('A')

def save(im, name, q=80):
    im.save(OUT / f'{name}.webp', 'WEBP', quality=q, method=6, alpha_quality=90)
    print(name, im.size, (OUT / f'{name}.webp').stat().st_size, 'byte')

def scaled(im, w, h): return im.resize((round(w), round(h)), Image.LANCZOS)

# dorso: corpo della busta aperta, sotto la cerniera della patta
body = rgba.crop((X0, BODY_TOP, X1 + 1, BODY_BOTTOM))
save(scaled(body, WIDTH, BODY_H * S), 'dorso')

# patta aperta: sopra la cerniera, già capovolta in verticale
flap = rgba.crop((X0, FLAP_TOP, X1 + 1, BODY_TOP)).transpose(Image.FLIP_TOP_BOTTOM)
save(scaled(flap, WIDTH, (BODY_TOP - FLAP_TOP) * S), 'patta-aperta')

# tasca: ciò che sta DAVANTI al biglietto, cioè le due alette laterali e la falda di sotto. Il rilevamento del bordo dal colore è instabile
# (la fodera verde è macchiata), così uso i punti misurati sul profilo dell'immagine: la V sale a destra e a sinistra con pendenza 1,
# due punte arrotondate vicino a x=160 e x=487 (y=160) e una valle centrale a x=323 (y=233). Il bordo sta 2 px più su per includere il contorno.
w = X1 + 1 - X0; h = BODY_BOTTOM - BODY_TOP
UP = 2
poly = [(-2, -UP), (150, 150 - UP), (166, 160 - UP), (323, 233 - UP), (480, 160 - UP), (496, 150 - UP), (w + 2, -UP), (w + 2, h), (-2, h)]
mask = Image.new('L', (w, h), 0)
ImageDraw.Draw(mask).polygon(poly, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(1.2))
front = body.copy(); front.putalpha(ImageChops.multiply(body.getchannel('A'), mask))
save(scaled(front, WIDTH, BODY_H * S), 'tasca')

# patta chiusa (solo il triangolo a V) e busta chiusa intera, allineate al corpo con scala verticale che ne uguaglia l'altezza
cy = BODY_H / (CBOTTOM - CTOP)
closed = rgba.crop((CX0, CTOP, CX1 + 1, CBOTTOM))
cw = CX1 + 1 - CX0
save(scaled(closed, WIDTH, BODY_H * S), 'chiusa')
tip = CTIP - CTOP
cflap = rgba.crop((CX0, CTOP, CX1 + 1, CTIP + 3))
tri = Image.new('L', cflap.size, 0)
ImageDraw.Draw(tri).polygon([(0, 0), (cflap.width, 0), (cflap.width / 2, tip + 2)], fill=255)
tri = tri.filter(ImageFilter.GaussianBlur(0.7))
cflap.putalpha(ImageChops.multiply(cflap.getchannel('A'), tri))
save(scaled(cflap, WIDTH, (tip + 3) * cy * WIDTH / cw), 'patta')

# biglietto
card = rgba.crop((KX0, KY0, KX1 + 1, KY1 + 1))
save(scaled(card, (KX1 + 1 - KX0) * S, (KY1 + 1 - KY0) * S), 'biglietto')

# timbro «Invia»: cerchio ad acquerello senza scritte
stamp = cutout(Image.open('assets/ref/form/F17-timbro-grana.webp').convert('RGB'), tol=22)
box = stamp.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
stamp = stamp.crop(box); side = max(stamp.size)
sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.paste(stamp, ((side - stamp.width) // 2, (side - stamp.height) // 2))
save(scaled(sq, 360, 360), 'timbro', 82)
