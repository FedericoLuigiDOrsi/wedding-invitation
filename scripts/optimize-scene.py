"""Crea le versioni ridotte per la scena mappa: public/scene/*.webp da public/library e public/illustrations.
Larghezza = circa 2.5x la larghezza CSS di destinazione, WebP qualità 80. Uso: python3 scripts/optimize-scene.py"""
from pathlib import Path
from PIL import Image

OUT = Path('public/scene')
# nome finale: (sorgente, larghezza px, qualità)
ITEMS = {
    'chiesa': ('public/illustrations/chiesa.webp', 600, 70),
    'villa': ('public/illustrations/villa.webp', 600, 70),
    'peonia-rosa': ('public/library/fiori-grandi/peonia-rosa.webp', 320, 80),
    'peonia-pesca': ('public/library/fiori-grandi/peonia-pesca.webp', 340, 80),
    'ramo-penna-a': ('public/library/ornamenti/ornamento-04.webp', 130, 80),
    'ramo-penna-b': ('public/library/ornamenti/ornamento-05.webp', 130, 80),
    'cipressi': ('public/library/paesaggio/paesaggio-02.webp', 150, 80),
    'ulivo': ('public/library/paesaggio/paesaggio-03.webp', 220, 80),
    'arbusto-fiorito': ('public/library/paesaggio/paesaggio-07.webp', 220, 80),
    'rametto-ulivo': ('public/library/fogliame/fogliame-01.webp', 200, 80),
    'ramo-arco': ('public/library/fogliame/fogliame-04.webp', 300, 80),
    'trio-rametti': ('public/library/fogliame/fogliame-trio-rametti.webp', 250, 80),
    'petalo-a': ('public/library/dettagli/dettaglio-01.webp', 110, 80),
    'petalo-b': ('public/library/dettagli/dettaglio-02.webp', 168, 80),
    'farfalla': ('public/library/dettagli/dettaglio-07.webp', 140, 80),
}
OUT.mkdir(parents=True, exist_ok=True)
for name, (src, width, quality) in ITEMS.items():
    image = Image.open(src).convert('RGBA')
    if image.width > width:
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    target = OUT / f'{name}.webp'
    image.save(target, 'WEBP', quality=quality, method=6)
    print(f'{name:16s} {image.width}x{image.height} {target.stat().st_size / 1024:6.1f} KB')
