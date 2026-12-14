<h1 align="center">Wedding Invitation</h1>

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
  <img src="assets/hero-light.svg" alt="An invitation that opens like an envelope: open the seal, scroll the day, reply in one tap." width="100%">
</picture>
</p>

<p align="center"><b>A paper wedding invitation turned into a phone-first website: open the envelope, scroll the day, reply in one tap.</b></p>

<p align="center">
  <img src="docs/img/invito-flow.gif" alt="The guest taps the wax seal, the envelope opens onto the names, then the page scrolls through the countdown, the calendar and the illustrated path from the church to the reception" width="360">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vite-1F1B17?style=flat-square&logo=vite&logoColor=white" alt="Vite"> <img src="https://img.shields.io/badge/GSAP-1F1B17?style=flat-square&logo=greensock&logoColor=white" alt="GSAP"> <img src="https://img.shields.io/badge/Cloudflare_Pages-1F1B17?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Pages"> <img src="https://img.shields.io/badge/Airtable-1F1B17?style=flat-square&logo=airtable&logoColor=white" alt="Airtable"> <img src="https://img.shields.io/badge/Next.js-1F1B17?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js"> <img src="https://img.shields.io/badge/Tailwind-1F1B17?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind"> <img src="https://img.shields.io/badge/Playwright-1F1B17?style=flat-square&logo=playwright&logoColor=white" alt="Playwright"> <img src="https://img.shields.io/badge/Claude_Code-1F1B17?style=flat-square&logo=claude&logoColor=white" alt="Claude Code">
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/stats-dark.svg">
  <img src="assets/stats-light.svg" alt="Seven layers; 38 requirements mapped to 223 test cases; 178 lines of server code; three languages." width="100%">
</picture>

## The idea

The couple already had a printed invitation: peonies, a wax seal, a terracotta and sage palette. The brief was to keep that feeling on a phone, where most guests would actually read it, and to make replying easier than sending a message.

> The names, date and places in this repository are made up. The real invitation and its guest list stay private; this copy runs in demo mode and sends no replies anywhere. The illustrations of the church and the villa are the real ones.

## What a guest sees

- **An envelope that opens.** A tap on the wax seal breaks it and the card slides out, with a way to skip straight to the details.
- **The day at a glance**: countdown, the month with the date circled by hand, and the programme from the ceremony to the cake.
- **An illustrated path** from the church to the reception, with pins that open Google Maps or Apple Maps.
- **Save the date** as a calendar file or straight into Google Calendar.
- **Reply in one tap.** Each family gets a personal link that already knows their surname and how many they are, so "yes, we'll be there" is a single touch; an open link with a full form covers everyone else, and a second reply replaces the first.
- **Three languages** (Italian, English, Spanish); the personal link opens in the family's language.

<table>
  <tr>
    <td width="33%"><img src="docs/img/invito-data.png" alt="Countdown and the month of May with the date circled by hand"></td>
    <td width="33%"><img src="docs/img/invito-luoghi.png" alt="Watercolour illustration of the church on the path, with a pin to open the maps"></td>
    <td width="33%"><img src="docs/img/invito-rsvp.png" alt="The end of the programme and the reply form, marked as a demo"></td>
  </tr>
</table>

<p align="center"><img src="docs/img/invito-desktop.png" alt="On a computer the invitation stays a phone-sized card over a blurred peony background" width="100%"></p>

## Design choices

- **Phone first, on purpose.** On a computer the page stays a phone-sized card over a blurred backdrop instead of stretching into a website.
- **Watercolour, not stock.** The illustrations were generated with AI image models from the printed invitation, then split into layers by small Python scripts in `tools/` so flowers, path and buildings can move separately.
- **A motion budget.** Every animation is measured and gets out of the way with `prefers-reduced-motion`; GSAP drives the envelope and the scroll.
- **One source for every word.** All text lives in `src/copy.js` and `src/lingue/`, and a unit test fails if a key is missing or unused.
- **Design tokens enforced.** `npm run check:tokens` fails on any raw colour, duration or easing outside `src/styles/tokens.css`.
- **A tiny backend.** Replies go through Cloudflare Pages Functions to Airtable; the token never reaches the browser and the personal link is the only credential.
- **Content before script.** If JavaScript fails the page still reads and the form still works; the intro always has a skip and never blocks.
- **A requirement without a test is not done.** Requirements have ids and each is mapped to tests in `tests/traceability.json`.

The design system, in Italian, is in [`DESIGN.md`](DESIGN.md).

## The system at a glance

<img src="assets/fig-0-overview.svg" alt="A guest opens a static site from WhatsApp; the site calls three server functions; only the functions talk to Airtable; a separate admin app serves the couple." width="100%">

The invitation is a static site. Three small server functions validate every input and are the only part that talks to Airtable, so the token never reaches a browser. The couple manages guests, tables, party favours, budget and suppliers in a separate admin on the same base. The full write-up has seven chapters:

| | Chapter | What it covers |
|---|---|---|
| 1 | [Context and constraints](docs/01-context.md) | Who opens it, on what, with what budget; what that rules out |
| 2 | [Architecture](docs/02-architecture.md) | Four parts, why the browser never talks to the database, hosting |
| 3 | [The seven layers](docs/03-layers.md) | Content, style, scene, motion, state, quality, data: one job, one folder, one rule each |
| 4 | [The personal link and the data](docs/04-link-and-data.md) | The six-character code, the three functions, validation, the Airtable model, limits |
| 5 | [The admin](docs/05-admin.md) | Nine sections: invitations and waiting room, tables with warnings, party favours, budget, suppliers, shopping, deliverables |
| 6 | [How I build it](docs/06-how-i-build.md) | Rules for agents, requirements with test ids, learning by doing |
| 7 | [Results and limits](docs/07-results-and-limits.md) | Numbers with their source, what this repository cannot show |

There is also [an interactive anatomy](docs/anatomia/index.html) of the seven layers (open the file in a browser) and a [one-file invitation template](template/index.html) to edit and reuse.

## The admin the couple uses

<table>
  <tr>
    <td width="50%"><img src="docs/screens/admin-01-dashboard.png" alt="Overview: alerts, answers to approve, budget and countdown"><br><sub><b>Overview.</b> Alerts, answers and budget at a glance.</sub></td>
    <td width="50%"><img src="docs/screens/admin-04-tavoli.png" alt="Tables: floor plan with seats and warnings"><br><sub><b>Tables.</b> A floor plan; a table over capacity shows a warning in red.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screens/admin-03-inviti.png" alt="Invitations: who has been sent a personal link and who is still to prepare"><br><sub><b>Invitations.</b> Send the personal link on WhatsApp, track who is still to invite.</sub></td>
    <td width="50%"><img src="docs/screens/admin-06-budget.png" alt="Budget: committed, paid and available"><br><sub><b>Budget.</b> Quotes, deposits and balance deadlines.</sub></td>
  </tr>
</table>

The nine screens are in [`docs/screens/`](docs/screens). They run on a small mock of the Airtable API with invented guests, so no real base was needed ([`gestionale/mock-airtable`](gestionale/mock-airtable)).

## Technology

| Part | Stack |
|---|---|
| Invitation | Vanilla JavaScript and CSS on Vite, GSAP for the envelope and the scroll, three languages (IT, EN, ES) |
| Server | Three Cloudflare Pages Functions (178 lines with the shared module), Airtable as the database |
| Admin | Next.js 14, Tailwind 3, Airtable; password gate, command palette |
| Guest page by token | Next.js 14 (`gestionale/webapp`), the earlier version of the guest page |
| Tests | 47 unit tests, 189 Playwright tests per profile on five device profiles, 31 admin tests; requirements mapped to tests in `tests/traceability.json` |
| Method | Written with **Claude Code** and Codex under rules in [`AGENTS.md`](AGENTS.md) and specs in [`specs/`](specs) |

### Repository map

| Path | What |
|---|---|
| `src/`, `index.html`, `public/` | the invitation site |
| `functions/` | the three Cloudflare Pages Functions |
| `tests/` | Playwright end-to-end tests and the requirements map |
| `specs/`, `AGENTS.md`, `DESIGN.md` | specs, rules for agents, design system (in Italian) |
| `gestionale/admin/` | the couple's admin |
| `gestionale/webapp/` | guest page by token |
| `gestionale/mock-airtable/` | the Airtable stand-in used for the screens |
| `template/` | a self-contained invitation template |
| `tools/`, `assets/` | scripts that split the illustrations into layers; generators of the pictures in this README |
| `docs/` | the write-up and the screenshots |

```bash
npm install
npm run dev                          # http://127.0.0.1:5173
node --test tests/unit/*.test.mjs    # unit tests
npm run test:e2e                     # Playwright
```

Without `VITE_RSVP_ENDPOINT` the reply form runs as a demo and keeps nothing. The admin: `cd gestionale/admin && npm install && npm test`; to run it on invented data see [`gestionale/mock-airtable/README.md`](gestionale/mock-airtable/README.md). Controls and residual risks of this public copy are in [PRIVACY.md](PRIVACY.md).

<p align="center"><sub>Personal project by Federico Luigi D'Orsi · built for a real wedding, published with invented names and places</sub></p>
