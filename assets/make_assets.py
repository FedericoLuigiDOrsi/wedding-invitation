#!/usr/bin/env python3
"""Generate the SVG assets of the README: hero film, stats, layer stack, chapter strips.

Usage: python3 assets/make_assets.py   # writes assets/*.svg

The un-animated state of every animated SVG is a meaningful still (the hero shows the
scroll journey), so people who ask for less motion get a poster, not a blank frame.
"""
from kit import *  # noqa: F401,F403

T = 24.0  # hero cycle, seconds


def pct(t):
    return t / T * 100


def window(name, a, b, fade=0.3, last=False):
    """Opacity envelope of a scene shown from second a to second b."""
    s = [] if a > 0 else [(0, "opacity:1")]
    if a > 0:
        s += [(0, "opacity:0"), (pct(a - 0.01), "opacity:0"), (pct(a + fade), "opacity:1")]
    s += [(pct(b - fade), "opacity:1"), (pct(b), "opacity:0"), (100, "opacity:0")]
    if last:
        s[-2:] = [(100, "opacity:0")]
    return keyframes(name, s)


# ---------------------------------------------------------------- hero film
SCENES = [  # (id, start, end, rail label, caption)
    (1, 0.0, 3.6, "LINK", ["A family opens its own link", "from WhatsApp"]),
    (2, 3.6, 7.4, "SEAL", ["A tap on the seal opens the envelope", "Skip is always there"]),
    (3, 7.4, 12.4, "SCROLL", ["One page, seven moments", "A path that draws itself as you scroll"]),
    (4, 12.4, 16.4, "REPLY", ["One tap to answer", "Name and party size come from the link"]),
    (5, 16.4, 20.6, "SERVER", ["Three small functions", "The token never reaches the browser"]),
    (6, 20.6, 24.0, "ADMIN", ["The couple sees answers, tables,", "budget, suppliers"]),
]


def phone(x=470, y=44, w=260, h=392):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="34" fill="{CARD}" stroke="{PAPER}" stroke-width="2"/>'
            f'<rect x="{x+w/2-34}" y="{y+10}" width="68" height="8" rx="4" fill="{INK}"/>')


def hero():
    st, body = [], []
    # fixed: ground, title block, rail
    body.append(f'<rect width="{W}" height="500" rx="14" fill="{INK}"/>')
    body.append(text(56, 62, "ONE GUEST, ONE LINK", 13, PAPER, mono=True, extra=' letter-spacing="3"'))
    body.append(text(56, 90, "Digital wedding invitation", 22, WHITE, weight=700))
    body.append(text(56, 112, "static site · 3 functions · Airtable · admin", 13, MUTED, mono=True))
    body.append(f'<line x1="56" y1="462" x2="1144" y2="462" stroke="{EDGE}" stroke-width="1.5"/>')
    for i, (sid, a, b, lab, cap) in enumerate(SCENES):
        x = 56 + i * 190
        nm = f"rail{sid}"
        st.append(keyframes(nm, [(0, f"fill:{MUTED}"), (pct(a) + 0.01, f"fill:{MUTED}"), (pct(a) + 0.02, f"fill:{ACCENT}"),
                                 (pct(b) - 0.01, f"fill:{ACCENT}"), (pct(b), f"fill:{MUTED}"), (100, f"fill:{MUTED}")])
                  + f".{nm}{{animation:{nm} {T}s linear infinite}}")
        body.append(text(x, 486, f"0{sid} {lab}", 13, ACCENT if sid == 3 else MUTED, mono=True, extra=f' class="{nm}" letter-spacing="2"'))
    dot = ""
    body.append(f'<circle cx="1144" cy="462" r="4" fill="{ACCENT}"/>')

    def scene(sid, inner, still=False):
        a, b = SCENES[sid - 1][1:3]
        nm = f"sc{sid}"
        st.append(window(nm, a, b, last=(sid == 6)) + f".{nm}{{animation:{nm} {T}s linear infinite;opacity:{1 if still else 0}}}")
        cap = SCENES[sid - 1][4]
        c = "".join(text(1144, 62 + 22 * i, ln, 15 if i == 0 else 13, WHITE if i == 0 else MUTED, "end", mono=(i > 0), weight=600 if i == 0 else 400)
                    for i, ln in enumerate(cap))
        body.append(f'<g class="{nm}">{c}{inner}</g>')

    def anim(cls, steps, extra=""):
        st.append(keyframes(cls, steps) + f".{cls}{{animation:{cls} {T}s ease-in-out infinite;{extra}}}")

    # 1 · link
    a, b = SCENES[0][1:3]
    s1 = phone() + f'<rect x="490" y="170" width="220" height="112" rx="12" fill="{INK}" stroke="{EDGE}"/>'
    s1 += text(506, 198, "You are invited", 15, WHITE, weight=600)
    s1 += (f'<text x="506" y="232" font-family="{MONO}" font-size="11" fill="{PAPER}">invito.example.com/?i=<tspan fill="{ACCENT}" font-weight="700">ABC123</tspan></text>')
    s1 += text(506, 262, "tap to open", 11, MUTED, mono=True)
    s1 += wire([(800, 232), (716, 232)], accent=True)
    s1 += text(812, 222, "6 characters:", 14, WHITE, weight=600) + text(812, 242, "the only identity", 14, WHITE, weight=600)
    s1 += text(812, 266, "no login, no account", 12, MUTED, mono=True)
    anim("p1", [(0, "opacity:1;transform:translateY(0)"), (pct(0.5), "opacity:1;transform:translateY(0)"), (pct(1.2), "opacity:1;transform:translateY(0)"),
                (pct(b), "opacity:1;transform:translateY(0)"), (100, "opacity:1")])
    scene(1, s1)

    # 2 · seal
    env = (f'<rect id="x" x="440" y="190" width="320" height="200" fill="{CARD}" stroke="{PAPER}" stroke-width="2"/>'
           f'<rect class="let" x="470" y="212" width="260" height="140" fill="{PAPER}"/>'
           f'<rect x="496" y="236" width="140" height="8" fill="{SAGE}"/><rect x="496" y="258" width="200" height="6" fill="{EDGE}"/><rect x="496" y="276" width="170" height="6" fill="{EDGE}"/>'
           f'<path d="M440,390 L600,300 L760,390 Z" fill="{CARD}" stroke="{PAPER}" stroke-width="2"/>'
           f'<path class="flap" d="M440,190 L760,190 L600,300 Z" fill="{EDGE}" stroke="{PAPER}" stroke-width="2"/>'
           f'<g class="seal"><circle cx="600" cy="300" r="28" fill="{ACCENT}"/>' + text(600, 306, "S&S", 15, WHITE, "middle", weight=800) + '</g>')
    env += f'<rect x="930" y="392" width="214" height="34" rx="17" fill="none" stroke="{PAPER}" stroke-width="1.5"/>' + text(1037, 414, "SKIP TO DETAILS", 12, PAPER, "middle", mono=True, extra=' letter-spacing="2"')
    anim("flap", [(0, "transform:scaleY(1)"), (pct(5.0), "transform:scaleY(1)"), (pct(5.9), "transform:scaleY(-1)"), (100, "transform:scaleY(-1)")], "transform-box:fill-box;transform-origin:50% 0")
    anim("seal", [(0, "opacity:1;transform:scale(1)"), (pct(4.6), "opacity:1;transform:scale(1)"), (pct(4.9), "opacity:1;transform:scale(1.18)"), (pct(5.4), "opacity:0;transform:scale(.6)"), (100, "opacity:0")], "transform-box:fill-box;transform-origin:50% 50%")
    anim("let", [(0, "transform:translateY(0)"), (pct(5.4), "transform:translateY(0)"), (pct(6.8), "transform:translateY(-62px)"), (100, "transform:translateY(-62px)")])
    scene(2, env)

    # 3 · scroll journey (also the still)
    names = ["SEAL", "COUNTDOWN", "DATE", "MAP", "PLACES", "PROGRAMME", "REPLY"]
    s3 = phone() + f'<path class="trace" d="M600,92 L600,412" stroke="{SAGE}" stroke-width="2" fill="none" pathLength="1" stroke-dasharray="1" stroke-dashoffset="0"/>'
    anim("trace", [(0, "stroke-dashoffset:1"), (pct(7.7), "stroke-dashoffset:1"), (pct(11.7), "stroke-dashoffset:0"), (100, "stroke-dashoffset:0")])
    for i, n in enumerate(names):
        y = 92 + i * 53.3
        t0 = 7.7 + i * 0.58
        c = f"d{i}"
        st.append(keyframes(c, [(0, f"fill:{PAPER};r:5px"), (pct(t0), f"fill:{PAPER};r:5px"), (pct(t0) + 0.01, f"fill:{ACCENT};r:9px"),
                                (pct(t0 + 0.5), f"fill:{ACCENT};r:7px"), (100, f"fill:{ACCENT};r:7px")]) + f".{c}{{animation:{c} {T}s ease-out infinite}}")
        s3 += f'<circle class="{c}" cx="600" cy="{y:.1f}" r="7" fill="{ACCENT}"/>' + text(618, round(y + 4, 1), n, 11, PAPER, mono=True, extra=' letter-spacing="1"')
    for i, ln in enumerate(["only transform and opacity", "the intro never blocks", "static version for reduced motion"]):
        s3 += f'<circle cx="86" cy="{206+i*34}" r="4" fill="{SAGE}"/>' + text(102, 211 + i * 34, ln, 13, MUTED, mono=True)
    s3 += text(80, 170, "HOW IT MOVES", 12, PAPER, mono=True, extra=' letter-spacing="3"')
    scene(3, s3, still=True)

    # 4 · reply
    s4 = phone()
    for i, (ytop, wfill) in enumerate([(120, 150), (172, 90), (224, 180)]):
        s4 += f'<rect x="490" y="{ytop}" width="220" height="34" rx="6" fill="{INK}" stroke="{EDGE}"/>'
        c = f"f{i}"
        t0 = 12.9 + i * 0.7
        st.append(keyframes(c, [(0, "transform:scaleX(0)"), (pct(t0), "transform:scaleX(0)"), (pct(t0 + 0.6), "transform:scaleX(1)"), (100, "transform:scaleX(1)")])
                  + f".{c}{{animation:{c} {T}s ease-out infinite;transform-box:fill-box;transform-origin:0 50%}}")
        s4 += f'<rect class="{c}" x="500" y="{ytop+13}" width="{wfill}" height="8" rx="4" fill="{PAPER}"/>'
    s4 += f'<rect class="btn" x="490" y="296" width="220" height="42" rx="21" fill="{ACCENT}"/>' + text(600, 322, "Yes, we will be there", 14, WHITE, "middle", weight=700)
    s4 += f'<rect x="490" y="350" width="220" height="42" rx="21" fill="none" stroke="{EDGE}" stroke-width="1.5"/>' + text(600, 376, "We cannot come", 14, MUTED, "middle")
    anim("btn", [(0, "transform:scale(1)"), (pct(15.0), "transform:scale(1)"), (pct(15.3), "transform:scale(.94)"), (pct(15.6), "transform:scale(1)"), (100, "transform:scale(1)")], "transform-box:fill-box;transform-origin:50% 50%")
    s4 += text(80, 170, "WITH A PERSONAL LINK", 12, PAPER, mono=True, extra=' letter-spacing="3"')
    for i, ln in enumerate(["one tap is enough", "the family record fills the rest", "an earlier answer can be edited"]):
        s4 += f'<circle cx="86" cy="{206+i*34}" r="4" fill="{SAGE}"/>' + text(102, 211 + i * 34, ln, 13, MUTED, mono=True)
    scene(4, s4)

    # 5 · server
    s5 = node(56, 190, 200, 100, "Phone", ["static site", "no secrets"])
    s5 += node(470, 170, 260, 140, "3 functions", ["nucleo · rsvp · album", "validate, trap bots", "AIRTABLE_TOKEN lives here"], "focal")
    s5 += (f'<rect x="920" y="164" width="224" height="200" rx="6" fill="{PAPER}" stroke="{PAPER}"/>' + text(936, 192, "RSVP", 13, DARKSUB, mono=True, extra=' letter-spacing="2"'))
    for i, (k, v) in enumerate([("Nome", "…"), ("Partecipa", "true"), ("N° Persone", "3"), ("Data risposta", "…")]):
        s5 += text(936, 224 + i * 30, k, 12, DARKSUB, mono=True) + f'<rect class="row{i}" x="1040" y="{212+i*30}" width="84" height="14" rx="3" fill="{ACCENT}"/>'
        anim(f"row{i}", [(0, "opacity:0"), (pct(18.4 + i * 0.3), "opacity:0"), (pct(18.7 + i * 0.3), "opacity:1"), (100, "opacity:1")])
    s5 += wire([(256, 240), (470, 240)], accent=True) + wire([(730, 240), (920, 240)], accent=True)
    s5 += wire([(156, 190), (156, 140), (1032, 140), (1032, 164)], dashed=True) + label(594, 144, "the browser never talks to the database", size=11)
    s5 += label(363, 232, "POST /api/rsvp", size=11) + label(825, 232, "REST + token", size=11)
    s5 += f'<circle class="pk1" cx="256" cy="240" r="6" fill="{PAPER}"/><circle class="pk2" cx="730" cy="240" r="6" fill="{PAPER}"/>'
    anim("pk1", [(0, "opacity:0;transform:translateX(0)"), (pct(16.9), "opacity:0;transform:translateX(0)"), (pct(17.0), "opacity:1;transform:translateX(0)"), (pct(17.9), "opacity:1;transform:translateX(214px)"), (pct(18.0), "opacity:0;transform:translateX(214px)"), (100, "opacity:0")])
    anim("pk2", [(0, "opacity:0;transform:translateX(0)"), (pct(18.0), "opacity:0;transform:translateX(0)"), (pct(18.1), "opacity:1;transform:translateX(0)"), (pct(18.9), "opacity:1;transform:translateX(190px)"), (pct(19.0), "opacity:0;transform:translateX(190px)"), (100, "opacity:0")])
    s5 += text(470, 350, "validated twice: browser, then server", 12, MUTED, mono=True) + text(470, 370, "honeypot field, length limits, 502 if the database is down", 12, MUTED, mono=True)
    scene(5, s5)

    # 6 · admin
    s6 = f'<rect x="260" y="140" width="320" height="220" rx="6" fill="{CARD}" stroke="{EDGE}" stroke-width="1.5"/>' + text(278, 168, "ANSWERS", 12, PAPER, mono=True, extra=' letter-spacing="3"')
    for i, (lab, wd, col) in enumerate([("confirmed", 210, ACCENT), ("pending", 140, PAPER), ("declined", 50, MUTED)]):
        c = f"b{i}"
        t0 = 21.0 + i * 0.5
        st.append(keyframes(c, [(0, "transform:scaleX(0)"), (pct(t0), "transform:scaleX(0)"), (pct(t0 + 0.9), "transform:scaleX(1)"), (100, "transform:scaleX(1)")])
                  + f".{c}{{animation:{c} {T}s ease-out infinite;transform-box:fill-box;transform-origin:0 50%}}")
        s6 += text(278, 206 + i * 50, lab, 12, MUTED, mono=True) + f'<rect class="{c}" x="278" y="{214+i*50}" width="{wd}" height="14" rx="3" fill="{col}"/>'
    s6 += f'<rect x="640" y="140" width="320" height="220" rx="6" fill="{CARD}" stroke="{EDGE}" stroke-width="1.5"/>' + text(658, 168, "TABLES", 12, PAPER, mono=True, extra=' letter-spacing="3"')
    import math
    for t in range(3):
        cx, cy = 700 + t * 100, 262
        s6 += f'<circle cx="{cx}" cy="{cy}" r="22" fill="none" stroke="{EDGE}" stroke-width="1.5"/>'
        for k in range(6):
            ang = k * math.pi / 3
            c = f"s{t}{k}"
            t0 = 21.2 + (t * 6 + k) * 0.08
            st.append(keyframes(c, [(0, f"fill:{INK}"), (pct(t0), f"fill:{INK}"), (pct(t0) + 0.01, f"fill:{ACCENT}"), (100, f"fill:{ACCENT}")]) + f".{c}{{animation:{c} {T}s linear infinite}}")
            s6 += f'<circle class="{c}" cx="{cx+36*math.cos(ang):.1f}" cy="{cy+36*math.sin(ang):.1f}" r="6" fill="{ACCENT}" stroke="{ACCENT}"/>'
    s6 += text(260, 392, "guests, tables, party favours, budget, suppliers: same Airtable base, separate app", 12, MUTED, mono=True)
    scene(6, s6)

    return svg(W, 500, "\n".join(body), "One guest, one link",
               "Six scenes: a family opens its personal link, the seal opens, the page scrolls through seven moments, one tap answers, three server functions write to Airtable, the couple sees the answers in the admin.",
               "".join(st))


# ---------------------------------------------------------------- stats
def stats():
    H = 196
    cards = [(250, "7 layers", "one page, seven concerns", "see chapter 3", False),
             (360, "38 → 223", "requirements mapped to test cases", "counted in source · invitation only", True),
             (290, "178 lines", "the whole server side", "3 functions + 1 shared module", False),
             (264, "3 languages", "IT · EN · ES, same keys", "checked by a unit test", False)]
    x, out = 0, []
    for w, big, lab, note, focal in cards:
        c = ACCENT if focal else INK
        out.append(f'<rect x="{x+0.5}" y="0.5" width="{w-1}" height="{H-1}" rx="8" fill="{PAPER2}" stroke="{PEACH}" stroke-width="1.5"/>'
                   f'<rect x="{x+20}" y="24" width="26" height="4" fill="{c}"/>'
                   + text(x + 20, 90, big, 38 if focal else 40, c, weight=800)
                   + text(x + 20, 130, lab, 15 if focal else 16, INK)
                   + text(x + 20, 162, note, 12, MUTED, mono=True))
        x += w + 12
    return svg(1200 - 0, H, "".join(out), "Numbers", "Seven layers; 38 requirements mapped to 223 test cases; 178 lines of server code; three languages.")


def stats_admin():
    H = 196
    cards = [(270, "9 sections", "the whole organisation", "wedding + organisation groups", False), (270, "11 routes", "API endpoints on one base", "one per area, plus login", False),
             (360, "31 tests", "logic apart from the screens", "run on 14 Dec 2026", True), (240, "30 s", "refresh of every screen", "and a freshness label", False)]
    x, out = 0, []
    for w, big, lab, note, focal in cards:
        c = ACCENT if focal else INK
        out.append(f'<rect x="{x+0.5}" y="0.5" width="{w-1}" height="{H-1}" rx="8" fill="{PAPER2}" stroke="{PEACH}" stroke-width="1.5"/>'
                   f'<rect x="{x+20}" y="24" width="26" height="4" fill="{c}"/>'
                   + text(x + 20, 90, big, 40, c, weight=800) + text(x + 20, 130, lab, 16, INK) + text(x + 20, 162, note, 12, MUTED, mono=True))
        x += w + 12
    return svg(1200, H, "".join(out), "Admin numbers", "Nine sections, eleven API routes, thirty-one tests, a thirty second refresh.")


# ---------------------------------------------------------------- layer stack (exploded view)
LAYERS = [("7", "Data", "functions/api · _lib/airtable.js"), ("6", "Quality", "tests · traceability.json · check-tokens"),
          ("5", "State", "nav · rsvp-float · aperto · copy"), ("4", "Motion", "intro · journey · map-scene · motion-budget"),
          ("3", "Scene", "library · scene · hero-scene · flora.json"), ("2", "Style", "tokens.css · main.css"), ("1", "Content", "index.html · specs")]


def layers():
    H, top, step = 560, 78, 62
    cyc = 14.0
    st, out = [], [f'<rect width="{W}" height="{H}" rx="14" fill="{INK}"/>',
                   text(40, 46, "IN MOTION · THE SEVEN LAYERS, STACKED AND EXPLODED", 13, PAPER, mono=True, extra=' letter-spacing="3"')]
    for i, (n, name, files) in enumerate(LAYERS):
        y = top + i * step
        coll = (len(LAYERS) - 1 - i) * 0  # collapsed offset computed below
        delta = 190 - i * step + (len(LAYERS) - 1 - i) * 0  # pull every bar towards y≈top+190 with 12px overlap steps
        delta = (top + 190 + (i * 14)) - y
        c = f"L{i}"
        p = lambda t: t / cyc * 100
        st.append(keyframes(c, [(0, f"transform:translateY({delta}px)"), (p(1.5), f"transform:translateY({delta}px)"), (p(4), "transform:translateY(0)"),
                                (p(9.5), "transform:translateY(0)"), (p(12), f"transform:translateY({delta}px)"), (100, f"transform:translateY({delta}px)")])
                  + f".{c}{{animation:{c} {cyc}s ease-in-out infinite}}")
        lab = keyframes(c + "t", [(0, "opacity:0"), (p(3.5), "opacity:0"), (p(4.5), "opacity:1"), (p(9), "opacity:1"), (p(10), "opacity:0"), (100, "opacity:0")]) + f".{c}t{{animation:{c}t {cyc}s linear infinite}}"
        st.append(lab)
        fill = ACCENT if name == "Motion" else CARD
        nc = WHITE
        sc = SUBACC if name == "Motion" else MUTED
        out.append(f'<g class="{c}"><rect x="140" y="{y}" width="920" height="50" rx="8" fill="{fill}" stroke="{PAPER}" stroke-width="1.5"/>'
                   + text(166, y + 32, n, 22, nc, weight=800)
                   + f'<g class="{c}t">' + text(210, y + 22, name, 17, nc, weight=700) + text(210, y + 40, files, 12, sc, mono=True) + '</g></g>')
    out.append(text(140, H - 24, "each layer has one job, one folder and one rule; chapter 3 tells them one by one", 13, MUTED, mono=True))
    return svg(W, H, "\n".join(out), "The seven layers", "Seven bars stack and explode: content, style, scene, motion, state, quality, data.", "".join(st))


# ---------------------------------------------------------------- chapter strips
CHAPTERS = [("01", "Context and constraints"), ("02", "Architecture"), ("03", "The seven layers"), ("04", "The personal link and the data"),
            ("05", "The admin"), ("06", "How I build it"), ("07", "Results and limits"), ("A", "Anatomy, interactive")]


def strip(num, title):
    H = 110
    word = "APPENDIX" if num.isalpha() else "CHAPTER"
    body = (f'<rect width="{W}" height="{H}" rx="12" fill="{INK}"/>'
            f'<rect width="130" height="{H}" rx="12" fill="{ACCENT}"/><rect x="118" width="12" height="{H}" fill="{ACCENT}"/>'
            + text(65, 72, num, 48, WHITE, "middle", weight=900)
            + text(164, 44, f"INVITATION SYSTEM · WRITE-UP · {word} {num}", 13, PAPER, mono=True, extra=' letter-spacing="3"')
            + text(164, 82, title, 32, WHITE, weight=700)
            + f'<circle cx="{W-48}" cy="{H/2}" r="9" fill="none" stroke="{PAPER}" stroke-width="2"/>')
    return svg(W, H, body, f"{word.title()} {num}", f"{word.title()} {num}: {title}.")


if __name__ == "__main__":
    files = {"hero.svg": hero(), "stats.svg": stats(), "stats-admin.svg": stats_admin(), "layers.svg": layers()}
    files.update({f"chapter-{n}.svg": strip(n, t) for n, t in CHAPTERS})
    for name, t in files.items():
        (OUT / name).write_text(t, encoding="utf-8")
    assert all(t.count("<svg") == 1 and "</svg>" in t for t in files.values())
    print(f"{len(files)} files written to {OUT}")
