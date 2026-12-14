#!/usr/bin/env python3 -I
"""F05/F19/F36: scompone un'illustrazione unica in pezzi modulari che si ricompongono esattamente. Due profili:
  s1b  (F36, predefinito): scena del percorso disegnata da Codex, 1000×2100 su avorio quasi uniforme → 8 pezzi, WebP 760 px di larghezza.
  f19  (F05/F19, scena precedente, «Scena precedente (F33)» nel pannello ?prova): 843×1866, 7 pezzi, sfondo con velature. Immagini già generate in public/scene/percorso/, non serve rifarle.
Come: ogni pezzo ha un'area "nucleo" disegnata a mano (SEEDS, coordinate sul disegno); un watershed sul disegno stesso assegna il resto dei pixel, così i confini
cadono nei vuoti tra le chiome e lungo i bordi del sentiero. Il confine duro è poi sfumato (gaussiana) in pesi w_k che sommano a 1. Ogni pezzo ha opacità α·w_k
(α = opacità del disegno, colore dritto uguale per tutti): la SOMMA dei pezzi è esattamente il disegno, nessuna erosione. Sul sito i pezzi si sommano
(mix-blend-mode: plus-lighter in un gruppo isolato); "over" lascerebbe un velo di avorio sulle cuciture.
Ritaglio dello sfondo (s1b): lo sfondo è avorio quasi uniforme (±2 livelli), la villa è bianca (≥ 10 livelli sopra lo sfondo): il fondo è la parte connessa ai bordi (o una
sacca grande) a distanza ≤ BG_NEAR dal colore di fondo; l'opacità sale da 0 a 1 in pochi livelli e il bordo si ammorbidisce con una gaussiana di 1,2 px: niente aloni, niente buchi nella villa.
Uso: python3 -I tools/map_layers.py s1b assets/ref/f36/S1b-scena-completa.png public/scene/percorso-s1b [--check cartella]
     python3 -I tools/map_layers.py f19 assets/ref/giro-28-10/F05-percorso-completo.png public/scene/percorso [--check cartella]
→ stampa la mappa dei pezzi in % (per index.html); con --check salva la ricomposizione, l'errore, la prova su sfondo scuro e i singoli pezzi per l'occhio."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

PROFILES = {
 'f19': dict(width=None, quality=68, alpha_quality=40, sigma=11, seed_scale=1.0, tight=False, blur=0,
  seeds={
   'chiesa': [[(300, 90), (843, 90), (843, 490), (780, 490), (700, 462), (520, 455), (395, 398), (235, 398), (235, 300), (300, 250)]],
   'isola-1': [[(250, 428), (370, 428), (382, 472), (330, 482), (262, 452)], [(195, 380), (260, 380), (400, 430), (400, 592), (195, 592)], [(392, 498), (470, 498), (470, 535), (392, 535)]],
   'isola-2': [[(500, 505), (556, 505), (600, 560), (692, 604), (726, 690), (700, 718), (640, 700), (560, 610)],
               [(566, 500), (843, 500), (843, 610), (700, 640), (566, 592)],
               [(404, 612), (520, 612), (520, 700), (404, 700)], [(548, 632), (612, 632), (612, 738), (548, 738)],
               [(474, 742), (640, 742), (640, 790), (474, 790)],
               [(350, 600), (430, 600), (430, 770), (350, 770)], [(790, 600), (843, 600), (843, 742), (790, 742)]],
   'isola-3': [[(654, 756), (835, 756), (835, 872), (654, 872)], [(524, 826), (654, 826), (654, 950), (524, 950)],
               [(494, 800), (556, 800), (572, 990), (512, 990)], [(700, 880), (843, 880), (843, 1000), (700, 1000)], [(560, 960), (690, 960), (690, 1062), (560, 1062)]],
   'isola-4': [[(292, 764), (452, 764), (452, 900), (292, 900)], [(262, 832), (302, 832), (302, 1040), (262, 1040)],
               [(62, 884), (302, 884), (302, 1040), (62, 1040)], [(12, 1012), (190, 1012), (190, 1204), (12, 1204)],
               [(300, 1040), (470, 1030), (470, 1062), (300, 1080)], [(170, 1100), (270, 1100), (300, 1250), (230, 1250)]],
   'isola-5': [[(446, 1022), (480, 1022), (480, 1090), (446, 1090)], [(342, 1104), (570, 1104), (570, 1252), (342, 1252)],
               [(264, 1124), (482, 1124), (482, 1282), (270, 1204)], [(482, 1252), (572, 1252), (572, 1312), (482, 1312)], [(572, 1120), (843, 1120), (843, 1300), (572, 1300)]],
   'villa': [[(0, 1345), (660, 1345), (660, 1642), (0, 1642)], [(40, 1652), (560, 1652), (560, 1780), (40, 1780)]],
  },
  bands={'isola-2': (470, 795), 'isola-3': (795, 1035), 'isola-4': (1035, 1312)}),
 # F36: coordinate dei nuclei sull'immagine mostrata a 952×2000 (×1,05 = originale); il profilo le porta alla larghezza di lavoro.
 's1b': dict(width=int(os.environ.get('W', 700)), quality=int(os.environ.get('Q', 58)), alpha_quality=int(os.environ.get('AQ', 15)), sigma=int(os.environ.get('SIGMA', 12)), seed_scale=1.05 * int(os.environ.get('W', 700)) / 1000, tight=True, blur=1.2,
  # pareti bianche della villa: quasi identiche allo sfondo e a contatto con il bordo sinistro, qui lo sfondo non entra mai (poligoni sull'immagine a 952×2000)
  keep=[[(0, 1290), (470, 1290), (470, 1580), (0, 1580)], [(460, 1395), (600, 1395), (600, 1520), (460, 1520)]],
  seeds={
   'chiesa': [[(335, 70), (952, 70), (952, 470), (700, 478), (560, 450), (335, 400)]],
   'pino-sx': [[(20, 300), (290, 300), (290, 520), (20, 520)], [(0, 520), (300, 520), (300, 760), (0, 760)]],
   'sentiero-1': [[(640, 540), (952, 540), (952, 830), (640, 830)], [(330, 560), (470, 560), (470, 700), (330, 700)]],
   'sentiero-2': [[(360, 730), (440, 730), (440, 900), (360, 900)], [(410, 900), (640, 900), (640, 1050), (410, 1050)], [(770, 880), (940, 880), (940, 1180), (770, 1180)]],
   'ulivi-sx': [[(40, 1130), (300, 1130), (300, 1290), (40, 1290)], [(230, 1010), (500, 1010), (500, 1300), (230, 1300)]],
   'sentiero-3': [[(600, 1220), (940, 1220), (940, 1420), (600, 1420)], [(600, 1150), (700, 1150), (700, 1330), (600, 1330)]],
   'giardino-dx': [[(640, 1500), (952, 1500), (952, 1980), (640, 1980)], [(380, 1620), (640, 1620), (640, 1850), (380, 1850)]],
   'villa': [[(0, 1290), (560, 1290), (560, 1650), (0, 1650)], [(0, 1650), (380, 1650), (380, 1980), (0, 1980)]],
  },
  bands={'sentiero-1': (480, 830), 'sentiero-2': (830, 1130), 'sentiero-3': (1130, 1500), 'giardino-dx': (1500, 1620)}),
}

args = [a for a in sys.argv[1:] if not a.startswith('--')]
prof_name, src, out = args[0], args[1], args[2]
P = PROFILES[prof_name]
SEEDS, BANDS, SIGMA, TIGHT = P['seeds'], P['bands'], P['sigma'], P['tight']
ORDER = list(SEEDS)
check = sys.argv[sys.argv.index('--check') + 1] if '--check' in sys.argv else None
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGB')
if P['width']:
    im = im.resize((P['width'], round(im.height * P['width'] / im.width)), Image.LANCZOS)
W, H = im.size
a = np.asarray(im).astype(float)
bg = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), axis=0)   # sfondo misurato sui bordi
PAGE = bg if TIGHT else np.array([251, 248, 243], float)   # s1b: il disegno è scomposto rispetto al suo stesso sfondo (--color-paper differisce di 1 livello)
d = np.abs(a - bg).sum(axis=2)

# Opacità originale.
if TIGHT:
    BG_NEAR = 8
    near = d <= BG_NEAR
    lab, n = nd.label(near)
    sizes = nd.sum(near, lab, range(1, n + 1))
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    core = np.isin(lab, list(edge))   # fondo: solo la parte connessa ai bordi; le sacche tra le chiome restano avorio (sull'avorio della scheda non si vedono)
    prot = Image.new('L', (W, H), 0)
    for poly in P.get('keep', []):
        ImageDraw.Draw(prot).polygon([(x * P['seed_scale'], y * P['seed_scale']) for x, y in poly], fill=255)
    core &= ~(np.asarray(prot) > 0)
    ring = nd.binary_dilation(core, iterations=3) & ~core      # solo qui l'opacità sale a gradini: il resto è disegno pieno
    alpha = np.where(core, 0.0, np.where(ring, np.clip((d - 4) / 8, 0, 1), 1.0))
    if P['blur']:
        alpha = nd.gaussian_filter(alpha, P['blur'])
    alpha = np.maximum(alpha, (~nd.binary_dilation(core, iterations=3)).astype(float))   # l'interno non si alleggerisce con la sfumatura
    alpha[alpha < 0.03] = 0
    outside = core
else:
    lab, _ = nd.label(d <= 34)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    outside = np.isin(lab, list(edge))
    alpha = np.where(outside, np.clip((d - 5) / 40, 0, 1), 1.0)
    alpha[alpha < 0.04] = 0
# colore dritto (non premoltiplicato) tale che α·c + (1−α)·PAGE = originale
safe = np.maximum(alpha, 1e-3)[..., None]
color = np.clip((a - (1 - alpha[..., None]) * PAGE) / safe, 0, 255)

# Etichette: watershed con i nuclei come marcatori; le creste sono i vuoti tra le chiome.
S = P['seed_scale']
ink = nd.gaussian_filter(np.clip(d / 90, 0, 1), 2.0 if not P['width'] else 1.6)
elev = (255 * (1 - ink)).astype(np.uint8)
R, G, B = a[..., 0], a[..., 1], a[..., 2]
if TIGHT:
    sand = (R >= 225) & ((R - B) >= 14) & ((R - B) <= 70) & ((G - B) >= 6) & ((R - G) <= 30) & (alpha > 0.5)
else:
    sand = (R >= 228) & ((R - B) >= 16) & ((R - B) <= 75) & ((G - B) >= 8) & ((R - G) <= 30)
it = 1 if P['width'] else 1
sand = nd.binary_closing(nd.binary_opening(sand, iterations=2), iterations=4)
lab_s, n_s = nd.label(sand)
path = lab_s == (np.argmax(nd.sum(sand, lab_s, range(1, n_s + 1))) + 1)
path = nd.binary_erosion(nd.binary_fill_holes(nd.binary_closing(path, iterations=6)), iterations=3)
yy = np.arange(H)[:, None]
markers = np.zeros((H, W), np.int16)
for name, (y0, y1) in BANDS.items():   # il sentiero ha la precedenza sui nuclei: il pezzo si taglia lungo i suoi cordoli
    markers[path & (yy >= y0 * S) & (yy < y1 * S)] = ORDER.index(name) + 1
for i, name in enumerate(ORDER, 1):
    m = Image.new('L', (W, H), 0)
    for poly in SEEDS[name]:
        ImageDraw.Draw(m).polygon([(x * S, y * S) for x, y in poly], fill=255)
    markers[(np.asarray(m) > 0) & (markers == 0)] = i
labels = nd.watershed_ift(elev, markers)
# Isolotti staccati (ciuffi, un cipresso lontano): un pezzo non deve avere frammenti sparsi, vanno al pezzo che li circonda.
solid = alpha > 0.3
for k in range(1, len(ORDER) + 1):
    comp, n = nd.label(nd.binary_dilation((labels == k) & solid, iterations=3))
    for c in range(1, n + 1):
        region = comp == c
        if (region & (labels == k) & solid).sum() > 4000 * (S if TIGHT else 1) ** 2: continue
        ring = nd.binary_dilation(region, iterations=25) & ~region & solid & (labels != k)
        if ring.any(): labels[region & (labels == k)] = np.bincount(labels[ring]).argmax()

# Pesi morbidi, somma 1 ovunque (la gaussiana di una partizione dell'unità è una partizione dell'unità).
w = np.stack([nd.gaussian_filter((labels == i).astype(float), SIGMA) for i in range(1, len(ORDER) + 1)])
w[w < 0.006] = 0       # code della gaussiana: niente brandelli lontani dal confine
w /= w.sum(axis=0, keepdims=True)

pieces = {name: alpha * w[k] for k, name in enumerate(ORDER)}

layout = {}
for name, ak in pieces.items():
    al = (ak * 255 + 0.5).astype(np.uint8)
    c = np.cumsum(ak.sum(axis=1))   # dove sta la massa del pezzo (10%–90%): da lì partono e finiscono i tempi di ingresso
    ys, xs = np.where(al > 0)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    rgba = np.dstack([color.astype(np.uint8), al])[y0:y1, x0:x1]
    Image.fromarray(rgba).save(os.path.join(out, f'{name}.webp'), 'WEBP', quality=P['quality'], alpha_quality=P['alpha_quality'], method=6)
    pct = lambda v, t: round(v * 100 / t, 3)
    layout[name] = {'x': pct(x0, W), 'y': pct(y0, H), 'w': pct(x1 - x0, W), 'px': [int(x1 - x0), int(y1 - y0)], 'at': [int(x0), int(y0)], 'span': [int(np.searchsorted(c, 0.1 * c[-1])), int(np.searchsorted(c, 0.9 * c[-1]))],
                    'from': pct(int(np.searchsorted(c, 0.1 * c[-1])), H), 'to': pct(int(np.searchsorted(c, 0.9 * c[-1])), H)}

if check:
    os.makedirs(check, exist_ok=True)
    # ricomposizione sommando i webp salvati (quantizzazione compresa) nello spazio premoltiplicato, poi sulla carta
    acc = np.zeros((H, W, 4))
    for name in ORDER:
        l = np.asarray(Image.open(os.path.join(out, f'{name}.webp')).convert('RGBA')).astype(float) / 255
        x0, y0 = layout[name]['at']
        h_, w_ = l.shape[:2]
        acc[y0:y0 + h_, x0:x0 + w_] += np.dstack([l[..., :3] * l[..., 3:], l[..., 3:]])
    A = np.clip(acc[..., 3:], 0, 1)
    canvas = np.clip(acc[..., :3], 0, 1) * 255 + PAGE * (1 - A)
    ref = np.where(outside[..., None] & (alpha[..., None] == 0), PAGE, a)
    err = np.abs(canvas - ref)
    print('errore ricomposizione: medio %.3f · p99.9 %.1f · max %.0f (livelli su 255)' % (err.mean(), np.percentile(err, 99.9), err.max()), file=sys.stderr)
    Image.fromarray(canvas.astype(np.uint8)).save(os.path.join(check, 'ricomposta.png'))
    Image.fromarray(np.clip(err.max(axis=2) * 12, 0, 255).astype(np.uint8)).save(os.path.join(check, 'errore-x12.png'))
    for tone, rgb in (('scuro', (28, 24, 22)), ('avorio', (251, 248, 243))):   # aloni e buchi si vedono su sfondo scuro, la villa non deve bucarsi
        Image.fromarray((np.clip(acc[..., :3], 0, 1) * 255 + np.array(rgb, float) * (1 - A)).astype(np.uint8)).save(os.path.join(check, f'su-{tone}.png'))
    pal = np.array([(230, 80, 80), (80, 160, 230), (90, 200, 120), (230, 190, 60), (170, 100, 220), (240, 130, 40), (60, 200, 200), (200, 80, 160)], float)
    tint = (w[:, :, :, None] * pal[:len(ORDER), None, None, :]).sum(axis=0)
    Image.fromarray((0.55 * a * 1 + 0.45 * tint).astype(np.uint8)).save(os.path.join(check, 'etichette.png'))
    for name in ORDER:  # ogni pezzo da solo su carta, come lo vede l'ospite quando gli altri non ci sono
        al = pieces[name][..., None]
        solo = color * al + PAGE * (1 - al)
        Image.fromarray(solo.astype(np.uint8)).save(os.path.join(check, f'solo-{name}.png'))
print(json.dumps({'size': [W, H], 'order': ORDER, 'layers': layout}, indent=1))
