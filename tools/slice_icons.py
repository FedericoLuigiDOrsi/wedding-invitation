#!/usr/bin/env python3 -I
"""Ritaglia icone a penna (linea scura su avorio) in WebP trasparenti, ricolorati con un colore unico.
Uso: python3 -I tools/slice_icons.py tavola.png out_dir nome1,nome2,... [--color 134,139,119] [--width 420] [--gap 20]"""
import sys, os, json
from PIL import Image, ImageFilter
a = sys.argv[1:]; src, out, names = a[0], a[1], a[2].split(",")
def opt(n, d): return a[a.index(n) + 1] if n in a else d
color = tuple(int(v) for v in opt("--color", "134,139,119").split(",")); width = int(opt("--width", 420)); gap = int(opt("--gap", 20))
im = Image.open(src).convert("RGB"); W, H = im.size
g = im.convert("L"); gp = g.load()
bg = sorted(gp[x, y] for x in range(0, W, 7) for y in (0, 1, H - 2, H - 1))[W // 14]
mask = g.point(lambda v: 255 if v < bg - 22 else 0)
S = 4; small = mask.resize((W // S, H // S), Image.BILINEAR).point(lambda v: 255 if v > 30 else 0)
small = small.filter(ImageFilter.MaxFilter(2 * (gap // S) + 1)); sp = small.load(); sw, sh = small.size
seen = [[False] * sw for _ in range(sh)]; boxes = []
for y in range(sh):
    for x in range(sw):
        if sp[x, y] and not seen[y][x]:
            st = [(x, y)]; seen[y][x] = True; x0 = x1 = x; y0 = y1 = y; n = 0
            while st:
                cx, cy = st.pop(); n += 1; x0 = min(x0, cx); x1 = max(x1, cx); y0 = min(y0, cy); y1 = max(y1, cy)
                for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                    if 0 <= nx < sw and 0 <= ny < sh and sp[nx, ny] and not seen[ny][nx]: seen[ny][nx] = True; st.append((nx, ny))
            if n * S * S > 4000: boxes.append((x0 * S, y0 * S, (x1 + 1) * S, (y1 + 1) * S))
boxes.sort(key=lambda b: (round(b[1] / (H / 3)), b[0]))
os.makedirs(out, exist_ok=True); man = []
for i, (x0, y0, x1, y1) in enumerate(boxes):
    pad = 10; c = g.crop((max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad)))
    lo = sorted(c.getdata())[len(c.getdata()) // 200]            # tono dei tratti più scuri
    alpha = c.point(lambda v: max(0, min(255, int((bg - v) * 255 / max(1, bg - lo)))))
    rgba = Image.new("RGBA", c.size, color + (0,)); rgba.putalpha(alpha)
    rgba = rgba.resize((width, int(rgba.height * width / rgba.width)), Image.LANCZOS)
    name = names[i] if i < len(names) else f"icona-{i+1:02d}"
    rgba.save(os.path.join(out, f"{name}.webp"), "WEBP", quality=88, method=6); man.append({"file": f"{name}.webp", "w": rgba.width, "h": rgba.height})
json.dump({"source": os.path.basename(src), "items": man}, open(os.path.join(out, "manifest.json"), "w"), indent=2)
print(len(man), "icone:", ", ".join(m["file"] for m in man))
