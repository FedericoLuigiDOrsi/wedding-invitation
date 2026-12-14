#!/usr/bin/env python3 -I
"""Ritaglio con sagoma OPACA: elimina lo sfondo avorio collegato ai bordi e lascia pieni tutti i pixel della sagoma.
Evita l'effetto 'fiore trasparente' del colore-su-alpha (petali chiari che lasciano vedere le foglie dietro).
Uso: python3 -I tools/cutout_opaque.py in.png out.webp [--width 480] [--quality 66] [--tol 34] [--crop]"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

def cutout(im, tol=34):
    im = im.convert("RGB"); W, H = im.size
    edge = [im.getpixel((x, y)) for x in range(0, W, 5) for y in (0, H - 1)] + [im.getpixel((x, y)) for y in range(0, H, 5) for x in (0, W - 1)]
    bg = tuple(sorted(c[i] for c in edge)[len(edge) // 2] for i in range(3))
    # maschera "vicino allo sfondo"
    near = Image.new("L", (W, H), 0); npx = near.load(); px = im.load()
    for y in range(H):
        for x in range(W):
            p = px[x, y]
            if abs(p[0] - bg[0]) + abs(p[1] - bg[1]) + abs(p[2] - bg[2]) <= tol: npx[x, y] = 255
    # flood fill dai bordi sul "vicino allo sfondo"
    flood = near.copy()
    for x in range(0, W, 3):
        for y in (0, H - 1):
            if flood.getpixel((x, y)) == 255: ImageDraw.floodfill(flood, (x, y), 128)
    for y in range(0, H, 3):
        for x in (0, W - 1):
            if flood.getpixel((x, y)) == 255: ImageDraw.floodfill(flood, (x, y), 128)
    fg = flood.point(lambda v: 0 if v == 128 else 255)          # sagoma: tutto ciò che NON è sfondo connesso
    fg = fg.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9))  # toglie l'alone avorio e ammorbidisce
    out = im.convert("RGBA"); out.putalpha(fg)
    return out

def main():
    a = sys.argv[1:]; src, dst = a[0], a[1]
    def opt(name, d): return int(a[a.index(name) + 1]) if name in a else d
    w, q, tol = opt("--width", 480), opt("--quality", 66), opt("--tol", 34)
    im = Image.open(src)
    out = cutout(im, tol)
    bbox = out.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    if "--crop" in a or True: out = out.crop((max(0, bbox[0] - 4), max(0, bbox[1] - 4), min(out.width, bbox[2] + 4), min(out.height, bbox[3] + 4)))
    out = out.resize((w, int(out.height * w / out.width)), Image.LANCZOS)
    out.save(dst, "WEBP", quality=q, method=6); print(dst, out.size)
main()
