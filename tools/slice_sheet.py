#!/usr/bin/env python3 -I
"""Ritaglia una tavola di elementi su sfondo avorio in WebP trasparenti, SENZA alterare i colori.
Maschera = tutto cio' che NON e' sfondo raggiungibile dal bordo (le parti chiare interne restano opache).
Uso: python3 -I tools/slice_sheet.py tavola.webp out_dir prefisso [--min-area 6000] [--gap 14] [--width 700] [--tol 10]
Elementi vicini entro --gap pixel vengono uniti (petali staccati). Scrive prefisso-NN.webp e manifest.json."""
import sys, json, os
from PIL import Image, ImageChops, ImageDraw, ImageFilter

def main():
    a = sys.argv[1:]; src, out, prefix = a[0], a[1], a[2]
    opt = {"--min-area": 6000, "--gap": 14, "--width": 700, "--tol": 10, "--hole-tol": 5, "--hole-min": 500, "--erode": 2, "--thin-tol": 18, "--thin-k": 7, "--up": 3}
    lineart = "--lineart" in a
    for i, v in enumerate(a):
        if v in opt: opt[v] = int(a[i + 1])
    im = Image.open(src).convert("RGB"); W, H = im.size
    edge = [im.getpixel((x, y)) for x in range(0, W, 7) for y in (0, 1, H - 2, H - 1)] + \
           [im.getpixel((x, y)) for y in range(0, H, 7) for x in (0, 1, W - 2, W - 1)]
    bg = tuple(sorted(c[i] for c in edge)[len(edge) // 2] for i in range(3))
    diff = ImageChops.difference(im, Image.new("RGB", im.size, bg)); r, g, b = diff.split()
    dl = ImageChops.lighter(ImageChops.lighter(r, g), b)
    cand = dl.point(lambda v: 255 if v < opt["--tol"] else 0)
    # sfondo = regione candidata connessa al bordo
    for x in range(0, W, 5):
        for y in (0, H - 1):
            if cand.getpixel((x, y)) == 255: ImageDraw.floodfill(cand, (x, y), 128)
    for y in range(0, H, 5):
        for x in (0, W - 1):
            if cand.getpixel((x, y)) == 255: ImageDraw.floodfill(cand, (x, y), 128)
    obj = cand.point(lambda v: 0 if v == 128 else 255)           # oggetto = non sfondo
    # buchi interni (tra steli e foglie) quasi esattamente color sfondo e abbastanza grandi -> trasparenti
    S2 = 2; hw, hh = W // S2, H // S2
    hole = dl.point(lambda v: 255 if v < opt["--hole-tol"] else 0).resize((hw, hh), Image.NEAREST)
    hole = ImageChops.multiply(hole, obj.resize((hw, hh), Image.NEAREST).point(lambda v: 255 if v > 0 else 0))
    hp = hole.load(); hseen = [[False] * hw for _ in range(hh)]; rm = Image.new("L", (hw, hh), 0); rp = rm.load()
    for y in range(hh):
        for x in range(hw):
            if hp[x, y] and not hseen[y][x]:
                st = [(x, y)]; hseen[y][x] = True; comp = []
                while st:
                    cx, cy = st.pop(); comp.append((cx, cy))
                    for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                        if 0 <= nx < hw and 0 <= ny < hh and hp[nx, ny] and not hseen[ny][nx]:
                            hseen[ny][nx] = True; st.append((nx, ny))
                if len(comp) * S2 * S2 >= opt["--hole-min"]:
                    for cx, cy in comp: rp[cx, cy] = 255
    # fessure sottili (spazi tra steli e foglie) quasi bianchi: tolte con un'apertura morfologica
    k = opt["--thin-k"] | 1
    # bianco puro neutro (spazi tra gli steli): tutti i canali >= 252 e quasi uguali tra loro
    lo = ImageChops.darker(ImageChops.darker(*im.split()[:2]), im.split()[2]); hi = ImageChops.lighter(ImageChops.lighter(*im.split()[:2]), im.split()[2])
    spread = ImageChops.subtract(hi, lo)
    white = ImageChops.multiply(lo.point(lambda v: 255 if v >= 252 else 0), spread.point(lambda v: 255 if v <= 4 else 0))
    near = white.resize((hw, hh), Image.NEAREST) if opt["--thin-tol"] else Image.new("L", (hw, hh), 0)
    near = ImageChops.multiply(near, obj.resize((hw, hh), Image.NEAREST).point(lambda v: 255 if v > 0 else 0))
    opened = near.filter(ImageFilter.MinFilter(k)).filter(ImageFilter.MaxFilter(k))
    thin = ImageChops.subtract(near, opened)
    rm = ImageChops.lighter(rm, thin)
    rm = rm.resize((W, H), Image.NEAREST).filter(ImageFilter.MaxFilter(3))
    obj = ImageChops.subtract(obj, rm)
    obj = obj.filter(ImageFilter.MedianFilter(3))                 # toglie puntini di rumore
    for _ in range(opt['--erode']): obj = obj.filter(ImageFilter.MinFilter(3))   # toglie l'alone chiaro
    inner = obj.filter(ImageFilter.MinFilter(3))                  # interno
    ring = ImageChops.subtract(obj, inner)
    soft = dl.point(lambda v: min(255, int(v * 255 / 36)))        # alpha morbido sul bordo
    alpha = ImageChops.lighter(inner, ImageChops.multiply(ring, soft))
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.7))
    # raggruppamento in elementi (maschera ridotta + dilatazione)
    S = 4; sw, sh = W // S, H // S
    sm = obj.resize((sw, sh), Image.BILINEAR).point(lambda v: 255 if v > 40 else 0)
    gdil = max(1, opt["--gap"] // S)
    sm = sm.filter(ImageFilter.MaxFilter(2 * gdil + 1)); sp = sm.load()
    seen = [[False] * sw for _ in range(sh)]; boxes = []
    for y in range(sh):
        for x in range(sw):
            if sp[x, y] and not seen[y][x]:
                st = [(x, y)]; seen[y][x] = True; x0 = x1 = x; y0 = y1 = y; n = 0
                while st:
                    cx, cy = st.pop(); n += 1
                    x0 = min(x0, cx); x1 = max(x1, cx); y0 = min(y0, cy); y1 = max(y1, cy)
                    for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                        if 0 <= nx < sw and 0 <= ny < sh and sp[nx, ny] and not seen[ny][nx]:
                            seen[ny][nx] = True; st.append((nx, ny))
                if n * S * S >= opt["--min-area"]: boxes.append((x0 * S, y0 * S, (x1 + 1) * S, (y1 + 1) * S))
    boxes.sort(key=lambda b: (round(b[1] / (H / 6)), b[0]))
    os.makedirs(out, exist_ok=True); manifest = []
    for i, (x0, y0, x1, y1) in enumerate(boxes, 1):
        x0 = max(0, x0 - 6); y0 = max(0, y0 - 6); x1 = min(W, x1 + 6); y1 = min(H, y1 + 6)
        if lineart:   # tratto sottile: ingrandisce e ricava l'alpha dal buio del tratto, colore salvia unico
            g = im.crop((x0, y0, x1, y1)).convert("L").resize(((x1 - x0) * opt["--up"], (y1 - y0) * opt["--up"]), Image.LANCZOS)
            bgL = sum(bg) / 3.0
            al = g.point(lambda v: max(0, min(255, int((bgL - v) * 255 / max(1, bgL - 110)))) ** 1 if v < bgL - 6 else 0)
            al = al.filter(ImageFilter.GaussianBlur(0.6)).point(lambda v: min(255, int(v * 1.25)))
            c = Image.new("RGBA", g.size, (0x86, 0x8B, 0x77, 0)); c.putalpha(al)
        else:
            c = im.crop((x0, y0, x1, y1)).convert("RGBA"); c.putalpha(alpha.crop((x0, y0, x1, y1)))
        bb = c.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        if bb: c = c.crop(bb)
        if c.width > opt["--width"]: c = c.resize((opt["--width"], int(c.height * opt["--width"] / c.width)), Image.LANCZOS)
        name = f"{prefix}-{i:02d}.webp"; c.save(os.path.join(out, name), "WEBP", quality=88, method=6)
        manifest.append({"file": name, "w": c.width, "h": c.height, "anchor": [0.5, 1.0], "source_box": [x0, y0, x1, y1]})
    json.dump({"source": os.path.basename(src), "bg": bg, "items": manifest}, open(os.path.join(out, "manifest.json"), "w"), indent=2)
    print(f"{len(manifest)} elementi, sfondo {bg}")
main()
