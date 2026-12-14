"""Shared drawing kit for the write-up assets (self-hosted SVG, no third-party rendering).

Same grammar and palette as the other showcase repositories: dark ground, paper for data, one accent
for "a person decides / what the current step has just written", mono uppercase labels,
orthogonal wires with arrow heads. Only the palette changes per project (THEME below).
Animations are CSS inside the SVG: they run where GitHub shows the image and stop
under prefers-reduced-motion (the still state is the default, un-animated one).
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent
# Palette of this repository (theme `wedding`, dark mode of the portfolio kit): brown ground, cream paper, one amber accent.
INK, CARD, EDGE, ZONE = "#2A1F1A", "#38291F", "#4D3A2D", "#33261D"
PAPER, PAPER2, ACCENT, SAGE, PEACH = "#F4EBDD", "#FBF8F3", "#E5841C", "#B3B38A", "#F4EBDD"
WHITE, MUTED, DARKSUB, SUBACC = "#F4EBDD", "#B3B38A", "#7C5C4C", "#4A2E14"
SANS = "Helvetica Neue, Helvetica, Arial, sans-serif"
MONO = "SFMono-Regular, Menlo, Consolas, monospace"
REDUCED = "@media (prefers-reduced-motion: reduce){*{animation:none!important}}"
W = 1200
KINDS = {  # fill, stroke, name colour, sub colour
    "node": (CARD, EDGE, WHITE, MUTED), "focal": (ACCENT, ACCENT, INK, SUBACC),
    "store": (PAPER, PAPER, INK, DARKSUB), "ghost": (INK, MUTED, WHITE, MUTED),
}


def svg(w, h, body, title, desc, style=""):
    slug = "".join(c if c.isalnum() else "-" for c in title.lower())[:30]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" '
            f'role="img" aria-labelledby="{slug}-t {slug}-d">\n'
            f'<title id="{slug}-t">{esc(title)}</title>\n<desc id="{slug}-d">{esc(desc)}</desc>\n'
            f'<style>{style}{REDUCED}</style>\n{body}\n</svg>\n')


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def fits(text, size, mono, room):
    width = len(text) * size * (0.6 if mono else 0.55)  # average glyph width, generous
    assert width <= room, f"text too wide ({width:.0f} > {room}): {text}"


def text(x, y, t, size=14, color=WHITE, anchor="start", mono=False, weight=400, extra=""):
    return (f'<text x="{x}" y="{y}" font-family="{MONO if mono else SANS}" font-size="{size}" font-weight="{weight}" '
            f'fill="{color}" text-anchor="{anchor}"{extra}>{esc(t)}</text>')


def node(x, y, w, h, name, sub=(), kind="node", left=False):
    fill, stroke, nc, sc = KINDS[kind]
    sub = [sub] if isinstance(sub, str) else list(sub)
    dash = ' stroke-dasharray="5 4"' if kind == "ghost" else ""
    base = y + h / 2 - (17 + 17 * len(sub)) / 2 + 14
    tx, anchor = (x + 18, "start") if left else (x + w / 2, "middle")
    fits(name, 17, False, w - 24)
    out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="6" fill="{fill}" stroke="{stroke}" stroke-width="1.5"{dash}/>',
           text(tx, round(base, 1), name, 17, nc, anchor, weight=600)]
    for i, s in enumerate(sub):
        fits(s, 13, True, w - 24)
        out.append(text(tx, round(base + 19 + 17 * i, 1), s, 13, sc, anchor, mono=True))
    return "".join(out)


def zone(x, y, w, h, label):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="none" stroke="{ZONE}" stroke-width="1.5" stroke-dasharray="4 4"/>'
            + text(x + 14, y + 20, label, 12, PAPER, mono=True, extra=' letter-spacing="2"'))


def wire(pts, accent=False, dashed=False, start=False, end=True, r=8):
    d = f"M{pts[0][0]},{pts[0][1]}"
    for (x0, y0), (x1, y1), (x2, y2) in zip(pts, pts[1:], pts[2:]):
        sx, sy = (x1 > x0) - (x1 < x0), (y1 > y0) - (y1 < y0)
        tx, ty = (x2 > x1) - (x2 < x1), (y2 > y1) - (y2 < y1)
        d += f" L{x1 - sx*r},{y1 - sy*r} Q{x1},{y1} {x1 + tx*r},{y1 + ty*r}"
    d += f" L{pts[-1][0]},{pts[-1][1]}"
    m = "ar" if accent else "am"
    attrs = (f' marker-end="url(#{m})"' if end else "") + (f' marker-start="url(#{m})"' if start else "")
    dash = ' stroke-dasharray="5 4"' if dashed else ""
    return f'<path d="{d}" fill="none" stroke="{ACCENT if accent else MUTED}" stroke-width="{2 if accent else 1.5}"{dash}{attrs}/>'


def label(x, y, t, anchor="middle", color=None, size=12):
    t = t.upper()
    w = len(t) * size * 0.6 + 12
    x0 = {"middle": x - w / 2, "start": x - 6, "end": x - w + 6}[anchor]
    return (f'<rect x="{x0:.1f}" y="{y - size - 3}" width="{w:.1f}" height="{size + 3}" fill="{INK}"/>'
            + text(x, y - 3, t, size, color or MUTED, anchor, mono=True))


def legend(y, items):
    out, x = [], 40
    for kind, t in items:
        fill, stroke = KINDS[kind][:2]
        dash = ' stroke-dasharray="3 3"' if kind == "ghost" else ""
        out.append(f'<rect x="{x}" y="{y-12}" width="16" height="16" rx="3" fill="{fill}" stroke="{stroke}"{dash}/>'
                   + text(x + 26, y + 1, t, 13, MUTED, mono=True))
        x += 26 + len(t) * 7.8 + 36
    return "".join(out)


DEFS = (f'<defs><marker id="am" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        f'<path d="M0,0 L10,5 L0,10 z" fill="{MUTED}"/></marker>'
        f'<marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        f'<path d="M0,0 L10,5 L0,10 z" fill="{ACCENT}"/></marker></defs>')


def figure(h, eyebrow, parts, title, desc, style=""):
    body = (DEFS + f'<rect width="{W}" height="{h}" rx="14" fill="{INK}"/>'
            + text(40, 46, eyebrow, 13, PAPER, mono=True, extra=' letter-spacing="3"') + "".join(parts))
    return svg(W, h, body, title, desc, style)


def keyframes(name, steps):
    """steps: list of (percent, css declarations) -> @keyframes block."""
    return "@keyframes %s{%s}" % (name, "".join(f"{p:.2f}%{{{c}}}" for p, c in steps))
