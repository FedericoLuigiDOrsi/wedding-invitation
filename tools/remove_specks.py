#!/usr/bin/env python3 -I
"""Toglie i 'granelli' staccati (piccole macchie isolate) dai ritagli trasparenti.
Uso: python3 -I tools/remove_specks.py in.webp out.webp [--min-frac 0.012]
Tiene le componenti connesse con area >= min-frac dell'area totale visibile; la più grande resta sempre."""
import sys
from PIL import Image, ImageFilter
a = sys.argv[1:]
frac = float(a[a.index("--min-frac") + 1]) if "--min-frac" in a else 0.012
im = Image.open(a[0]).convert("RGBA"); W, H = im.size
alpha = im.getchannel("A"); ap = alpha.load()
# collegamento tollerante: dilata la maschera per unire parti a pochi pixel di distanza (steli sottili)
bridge = alpha.point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(5)); bp = bridge.load()
label = [[0] * W for _ in range(H)]; areas = {}; n = 0
for y in range(H):
    for x in range(W):
        if bp[x, y] and not label[y][x]:
            n += 1; st = [(x, y)]; label[y][x] = n; cnt = 0
            while st:
                cx, cy = st.pop(); cnt += 1
                for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                    if 0 <= nx < W and 0 <= ny < H and bp[nx, ny] and not label[ny][nx]:
                        label[ny][nx] = n; st.append((nx, ny))
            areas[n] = cnt
total = sum(areas.values()); big = max(areas, key=areas.get)
keep = {k for k, v in areas.items() if k == big or v >= frac * total}
out = im.copy(); op = out.load(); removed = 0
for y in range(H):
    for x in range(W):
        k = label[y][x]
        if k and k not in keep:
            r, g, b, al = op[x, y]
            if al: op[x, y] = (r, g, b, 0); removed += 1
out.save(a[1], "WEBP", quality=86, method=6)
print(f"{a[0].split('/')[-1]}: componenti {len(areas)} -> {len(keep)}, pixel rimossi {removed}")
