#!/usr/bin/env python3
"""Draw the figures of the write-up as self-hosted SVG, in the style of the hero.

Usage: python3 assets/make_diagrams.py   # writes assets/fig-*.svg
Layouts are placed by hand (no auto layout): connectors are orthogonal, labels sit on an opaque mask.
"""
from kit import *  # noqa: F401,F403


def fig_overview():
    p = [zone(20, 80, 560, 200, "BROWSER · NO SECRETS"), zone(600, 80, 580, 200, "SERVER SIDE")]
    p += [node(40, 150, 190, 90, "Guest", ["phone, from WhatsApp", "link with a code"]),
          node(330, 150, 220, 90, "Static site", ["Vite · HTML · GSAP", "Cloudflare Pages"]),
          node(650, 150, 220, 90, "3 functions", ["nucleo · rsvp · album", "token is a secret here"], "focal"),
          node(930, 150, 230, 90, "Airtable", ["one base", "source of truth"], "store")]
    p += [wire([(230, 195), (330, 195)]), wire([(550, 195), (650, 195)]), wire([(870, 195), (930, 195)], accent=True)]
    p += [label(280, 187, "opens", size=11), label(600, 187, "/api/*", size=11), label(900, 187, "REST", size=11)]
    p += [wire([(440, 150), (440, 112), (1045, 112), (1045, 150)], dashed=True), label(742, 116, "never directly", size=11)]
    p += [node(330, 340, 220, 90, "Guest webapp", ["Next.js 14", "personal page by token"]),
          node(650, 340, 220, 90, "Admin", ["Next.js 14", "guests, tables, budget"], "node"),
          node(930, 340, 230, 90, "The couple", "decide, approve", "focal")]
    p += [wire([(550, 385), (600, 385), (600, 312), (1000, 312), (1000, 240)]),
          wire([(870, 385), (930, 385)], start=True), wire([(760, 340), (760, 312)], start=False, end=False)]
    p += [legend(476, [("focal", "a person decides / secret"), ("store", "data"), ("node", "code")])]
    return figure(500, "OVERVIEW · THE SYSTEM AT A GLANCE", p, "The system at a glance",
                  "A guest opens a static site from WhatsApp; the site calls three server functions; only the functions talk to Airtable; a separate admin app serves the couple.")


def fig_link():
    p = []
    p.append(text(600, 130, "https://invito.example.com/", 34, WHITE, "end", mono=True))
    p.append(text(600, 130, "?i=", 34, MUTED, "start", mono=True))
    p.append(f'<rect x="676" y="94" width="216" height="46" rx="6" fill="{ACCENT}"/>' + text(784, 128, "ABC123", 34, WHITE, "middle", mono=True, weight=700))
    p.append(label(784, 82, "6 characters, A-Z and 0-9", size=12, color=PAPER))
    cards = [("A personal greeting", "family name on the envelope"), ("Party size pre-filled", "from the family record"), ("The earlier answer", "shown, editable")]
    for i, (n, s) in enumerate(cards):
        x = 60 + i * 380
        p.append(node(x, 270, 320, 90, n, s))
        p.append(wire([(784, 140), (784, 196), (x + 160, 196), (x + 160, 270)], accent=True, r=10))
    p.append(node(60, 420, 520, 70, "No code, or a wrong one", "the generic form still works; the answer is saved anyway", "ghost"))
    p.append(node(620, 420, 520, 70, "The code is the only credential", "weak on purpose: zero budget, low risk, rate limit to evaluate", "ghost"))
    return figure(520, "THE PERSONAL LINK · ANATOMY", p, "Anatomy of the personal link",
                  "A URL with a six character code unlocks a greeting, a pre-filled party size and the earlier answer.")


def fig_sequence():
    xs = [110, 330, 600, 870, 1090]
    names = [("Guest", ""), ("Site", "main.js"), ("/api/rsvp", "function"), ("Airtable", "Nuclei, Invitati"), ("Airtable", "RSVP")]
    p = []
    for x, (n, s) in zip(xs, names):
        p.append(node(x - 80, 70, 160, 56, n, s, "focal" if n == "/api/rsvp" else "node"))
        p.append(f'<line x1="{x}" y1="126" x2="{x}" y2="610" stroke="{EDGE}" stroke-width="1.5" stroke-dasharray="4 4"/>')
    msgs = [(0, 1, 160, "fill in and send", False), (1, 2, 200, "POST name, presence, token, website=''", False),
            (2, 3, 285, "find the family by Token", False), (2, 4, 325, "latest answer of the family", False),
            (2, 4, 375, "PATCH the row, or POST a new one", True), (2, 3, 415, "RSVP Status per guest", False),
            (2, 1, 465, "{ ok, aggiornata }", False), (1, 0, 505, "closed envelope", False)]
    for a, b, y, t, acc in msgs:
        x0, x1 = xs[a], xs[b]
        p.append(wire([(x0, y), (x1, y)], accent=acc))
        p.append(label((x0 + x1) / 2, y - 8, t, size=11, color=ACCENT if acc else MUTED))
    p.append(f'<rect x="{xs[2]-90}" y="214" width="180" height="22" rx="4" fill="{CARD}" stroke="{EDGE}"/>' + text(xs[2], 230, "VALIDATE · DROP BOTS", 11, PAPER, "middle", mono=True))
    p.append(text(40, 590, "a trap field named website: if filled, the function answers ok and writes nothing", 12, MUTED, mono=True))
    return figure(630, "FLOW · SENDING OR EDITING AN ANSWER", p, "Sequence of an answer",
                  "Guest, site, function, Airtable: validate, find the family, update or create the answer row, set each guest's status, reply.")


def fig_data():
    p = [node(60, 150, 280, 110, "Nuclei", ["Token · Cognome Riferimento", "N Componenti · Lingua"], "store"),
         node(460, 150, 280, 110, "Invitati", ["Nome · RSVP Status", "N Persone · Allergie"], "store"),
         node(860, 150, 280, 110, "RSVP", ["Partecipa · N° Persone", "Allergie · Data risposta"], "store"),
         node(460, 340, 280, 90, "Tavoli", ["Nome · Capienza", "assigned from the admin"], "node"),
         node(60, 340, 280, 90, "App Config", ["album_unlocked", "album_url · wedding_date"], "ghost")]
    p += [wire([(340, 205), (460, 205)], start=True), label(400, 197, "1 : n", size=11),
          wire([(740, 205), (860, 205)], start=True), label(800, 197, "n : n", size=11),
          wire([(600, 260), (600, 340)], start=True), label(600, 304, "n : 1", size=11)]
    p.append(text(60, 480, "one RSVP row can link every member of a family: the whole family answers together", 13, MUTED, mono=True))
    p.append(text(60, 504, "status lives per family: four guests, 'three people' confirmed, all four show confirmed", 13, MUTED, mono=True))
    return figure(530, "DATA · ONE AIRTABLE BASE", p, "Data model",
                  "Families have guests; guests link to answers and to tables; a config table holds switches.")


# ---------------------------------------------------------------- admin
def fig_admin_map():
    p = [zone(20, 70, 1160, 190, "THE WEDDING"), zone(20, 280, 1160, 190, "ORGANISATION")]
    top = [("Overview", ["countdown · answers", "budget · urgent tasks"]), ("Invitations", ["personal links", "WhatsApp · who sent"]),
           ("Guests", ["filters · CSV", "waiting room"]), ("Tables", ["floor plan · drag", "warnings"]), ("Party favours", ["family boards", "board or list"])]
    bot = [("Activities", ["5 stages", "priority · progress"]), ("Purchases", ["5 stages", "tap to advance"]),
           ("Suppliers & expenses", ["quotes · deposits", "balance due"]), ("Budget", ["categories · months", "deadlines"])]
    for i, (n, sub) in enumerate(top):
        p.append(node(40 + i * 226, 110, 204, 120, n, sub, "focal" if n == "Invitations" else "node"))
    for i, (n, sub) in enumerate(bot):
        p.append(node(40 + i * 282, 320, 258, 120, n, sub))
    p.append(text(40, 508, "ACROSS EVERY PAGE", 12, PAPER, mono=True, extra=' letter-spacing="3"'))
    chips = ["search palette (Ctrl/Cmd K)", "refresh every 30 s + freshness label", "undo on destructive edits", "signed session", "installable (manifest)"]
    x = 40
    for c in chips:
        w = len(c) * 7.4 + 30
        p.append(f'<rect x="{x}" y="522" width="{w:.0f}" height="30" rx="15" fill="none" stroke="{EDGE}" stroke-width="1.5"/>' + text(x + 15, 542, c, 12, MUTED, mono=True))
        x += w + 12
    return figure(580, "ADMIN · NINE SECTIONS, ONE BASE", p, "Admin sections",
                  "Five sections for the wedding itself and four for the organisation, with cross-cutting features.")


def fig_invites():
    p = [zone(20, 70, 1160, 230, "FAMILIES WITH A PERSONAL LINK"), zone(20, 320, 1160, 200, "ANSWERS WITHOUT A LINK · THE WAITING ROOM")]
    p += [node(50, 130, 200, 90, "To invite", "has a code, not sent"), node(340, 130, 240, 90, "Sent", ["WhatsApp message", "who sent · when"]),
          node(670, 130, 220, 90, "Waiting", "sent, no answer: chase"), node(950, 110, 200, 60, "Confirmed", "people given", "store"), node(950, 190, 200, 60, "Declined", "whole family", "store")]
    p += [wire([(250, 175), (340, 175)], accent=True), wire([(580, 175), (670, 175)]),
          wire([(890, 160), (920, 160), (920, 140), (950, 140)]), wire([(890, 190), (920, 190), (920, 220), (950, 220)])]
    p += [label(295, 167, "copy link", size=11), label(625, 167, "no reply", size=11), text(670, 244, "partial: some guests answered", 12, MUTED, mono=True)]
    p += [node(50, 380, 220, 90, "Answer arrives", ["no personal link", "open mode"]), node(380, 380, 220, 90, "Waiting room", ["people parsed one", "per line"], "focal"),
          node(710, 380, 200, 90, "Approved", ["family and guests", "created"], "store"), node(950, 380, 200, 90, "Discarded", ["can be restored", "to the room"], "ghost")]
    p += [wire([(270, 425), (380, 425)]), wire([(600, 410), (710, 410)], accent=True), wire([(490, 470), (490, 500), (1050, 500), (1050, 470)], dashed=True), label(655, 402, "approve", size=11), label(770, 504, "discard", size=11)]
    p += [wire([(1050, 380), (1050, 356), (490, 356), (490, 380)], dashed=True), label(770, 360, "restore", size=11)]
    return figure(550, "INVITATIONS · FROM LINK TO ANSWER", p, "Invitation lifecycle",
                  "Families go from to invite, to sent, to waiting, to confirmed or declined. Answers without a link wait in a room where they are approved, discarded or restored.")


def fig_tables():
    import math
    p = [node(40, 90, 230, 360, "", "", "ghost")]
    p.append(text(60, 122, "TO SEAT", 12, PAPER, mono=True, extra=' letter-spacing="3"'))
    for i, (n, k) in enumerate([("Family A", "4 people"), ("Family B", "2 people"), ("Single guest", "1 person"), ("Family C", "3 people")]):
        p.append(f'<rect x="56" y="{140+i*64}" width="198" height="50" rx="6" fill="{CARD}" stroke="{EDGE}" stroke-width="1.5"/>' + text(72, 162 + i * 64, n, 15, WHITE, weight=600) + text(72, 180 + i * 64, k, 12, MUTED, mono=True))
    p.append(wire([(270, 232), (330, 232)], accent=True)); p.append(label(300, 224, "drag", size=11))
    def table(cx, cy, r, seats, filled, over=0, name="", split=False):
        out = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{CARD}" stroke="{PAPER if not over else ACCENT}" stroke-width="2"/>' + text(cx, cy + 5, name, 14, WHITE, "middle", weight=600)]
        for k in range(seats):
            a = k * 2 * math.pi / seats - math.pi / 2
            x, y = cx + (r + 20) * math.cos(a), cy + (r + 20) * math.sin(a)
            col = ACCENT if k >= seats - over else (PAPER if k < filled else INK)
            out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="9" fill="{col}" stroke="{PAPER if k >= filled else col}" stroke-width="1.5"/>')
        return "".join(out)
    p.append(table(470, 190, 44, 8, 8, name="T1"))
    p.append(table(700, 190, 44, 8, 5, name="T2"))
    p.append(table(930, 190, 44, 8, 8, over=2, name="T3"))
    p.append(f'<rect x="420" y="330" width="220" height="64" rx="8" fill="{CARD}" stroke="{PAPER}" stroke-width="2"/>' + text(530, 368, "T4 · rectangular", 14, WHITE, "middle", weight=600))
    for k in range(6):
        p.append(f'<circle cx="{446+k*36}" cy="312" r="9" fill="{PAPER}" stroke="{PAPER}"/><circle cx="{446+k*36}" cy="412" r="9" fill="{INK}" stroke="{PAPER}" stroke-width="1.5"/>')
    p.append(text(700, 322, "WARNINGS", 12, PAPER, mono=True, extra=' letter-spacing="3"'))
    for i, t in enumerate(["table over capacity (red seats, red border)", "a family split across tables", "a guest who declined is still seated", "a guest assigned to two tables"]):
        p.append(f'<circle cx="710" cy="{346+i*26}" r="5" fill="{ACCENT}"/>' + text(726, 351 + i * 26, t, 13, MUTED, mono=True))
    p.append(text(40, 480, "table shapes: round or rectangular · position saved · a move comes with a note on what changes", 12, MUTED, mono=True))
    return figure(510, "TABLES · THE FLOOR PLAN", p, "Floor plan of tables",
                  "Guests to seat on the left; round and rectangular tables with seats; red seats mark overbooking; a list of the four warnings.")


def fig_money():
    p = [node(40, 120, 240, 100, "Budget categories", ["allocated amount", "colour"], "store"),
         node(380, 120, 240, 100, "Suppliers", ["quote · deposit · date", "balance due date"]),
         node(720, 120, 240, 100, "Expenses", ["amount · quantity", "to pay / paid"]),
         node(380, 300, 240, 100, "Purchases", ["5 stages · cost", "to personalise?"]),
         node(40, 300, 240, 100, "Budget dashboard", ["spent · deposits", "committed per category"], "focal"),
         node(720, 300, 240, 100, "Upcoming deadlines", ["deposit and balance dates", "overdue · imminent · later"], "focal")]
    p += [wire([(380, 170), (280, 170)], start=True), wire([(620, 170), (720, 170)], start=True),
          wire([(500, 300), (500, 220)], start=True),
          wire([(160, 220), (160, 300)]), wire([(620, 205), (670, 205), (670, 350), (720, 350)])]
    p += [label(330, 162, "category", size=11), label(670, 162, "supplier", size=11), label(500, 266, "supplier", size=11)]
    p += [text(40, 450, "payment state of a supplier: to pay → deposit paid → settled   ·   tap an amount on the dashboard to edit it", 12, MUTED, mono=True)]
    return figure(490, "MONEY · FROM SUPPLIER TO DASHBOARD", p, "Money model",
                  "Suppliers belong to budget categories, expenses and purchases link to suppliers, and the dashboard sums what is spent, deposited and committed.")


def fig_pipelines():
    rows = [("PURCHASES", ["to order", "ordered", "in progress", "ready", "delivered"], 120, "tap the stage to advance it"),
            ("ACTIVITIES", ["idea", "design", "development", "production", "done"], 230, "priority 1 = high · overall progress shown"),
            ("SUPPLIER PAYMENT", ["to pay", "deposit paid", "settled"], 340, "deposit and balance dates feed the deadlines"),
            ("FAMILY ANSWER", ["waiting", "partial", "confirmed / declined"], 450, "from the website answer, else from the hand-set guest states")]
    p = []
    for name, stages, y, note in rows:
        p.append(text(40, y - 14, name, 12, PAPER, mono=True, extra=' letter-spacing="3"'))
        n = len(stages)
        w = 190 if n == 5 else 250
        for i, st in enumerate(stages):
            x = 40 + i * (w + 26)
            p.append(node(x, y, w, 56, st, kind="focal" if i == n - 1 else "node"))
            if i < n - 1:
                p.append(wire([(x + w, y + 28), (x + w + 26, y + 28)]))
        p.append(text(40 + n * (w + 26) + 4 if n == 5 else 40 + n * (w + 26) + 4, y + 33, "", 1, MUTED))
        p.append(text(1160, y + 70, note, 12, MUTED, "end", mono=True))
    return figure(560, "PIPELINES · THE FOUR STATE CHAINS", p, "State pipelines",
                  "Purchases, activities, supplier payments and family answers each move along a short chain of states.")


def fig_quality():
    gates = [("38", "requirement ids", "mapped in traceability.json"), ("223", "test cases", "invitation, counted in source"),
             ("47", "unit tests pass", "functions, run here"), ("5", "device profiles", "iPhone · SE · Pixel · reduced motion · desktop"),
             ("3", "Lighthouse gates", "perf ≥ 0.90 · a11y ≥ 0.95 · ≤ 700 KB"), ("31", "admin tests pass", "logic apart from the interface, run here")]
    p = []
    for i, (big, lab, sub) in enumerate(gates):
        x = 40 + (i % 3) * 380
        y = 90 + (i // 3) * 190
        focal = i in (0, 2)
        p.append(f'<rect x="{x}" y="{y}" width="360" height="170" rx="8" fill="{PAPER2}" stroke="{PAPER}" stroke-width="1.5"/>'
                 f'<rect x="{x+20}" y="{y+22}" width="26" height="4" fill="{ACCENT if focal else INK}"/>'
                 + text(x + 20, y + 84, big, 54, ACCENT if focal else INK, weight=800) + text(x + 20, y + 118, lab, 17, INK, weight=600)
                 + text(x + 20, y + 146, sub, 12, MUTED, mono=True))
    p.append(text(40, 490, "plus: a script that fails when a colour, space or duration is written outside the tokens", 12, MUTED, mono=True))
    return figure(520, "QUALITY · WHAT STANDS BEHIND 'DONE'", p, "Quality gates",
                  "Thirty-eight requirement ids, 223 test cases, forty-seven unit tests passing, five device profiles, three Lighthouse gates and thirty-one admin tests.")


if __name__ == "__main__":
    files = {"fig-0-overview.svg": fig_overview(), "fig-1-link.svg": fig_link(), "fig-2-sequence.svg": fig_sequence(), "fig-3-data.svg": fig_data(),
             "fig-4-admin.svg": fig_admin_map(), "fig-5-invites.svg": fig_invites(), "fig-6-tables.svg": fig_tables(),
             "fig-7-money.svg": fig_money(), "fig-8-pipelines.svg": fig_pipelines(), "fig-9-quality.svg": fig_quality()}
    for n, t in files.items():
        (OUT / n).write_text(t, encoding="utf-8")
    print(len(files), "figures written")
