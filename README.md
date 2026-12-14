<h1 align="center">💌 Wedding Invitation</h1>

<p align="center"><b>A paper wedding invitation turned into a phone-first website: open the envelope, scroll the day, reply in one tap.</b></p>

<p align="center">
  <img src="docs/img/invito-flow.gif" alt="The guest taps the wax seal, the envelope opens onto the names, then the page scrolls through the countdown, the calendar and the illustrated path from the church to the reception" width="360">
</p>

## The idea

The couple already had a printed invitation: peonies, a wax seal, a terracotta and sage palette. The brief was to keep that feeling on a phone, where most guests would actually read it, and to make replying easier than sending a message.

> The names, date and places in this repository are made up. The real invitation stays private; this copy runs in demo mode and sends no replies anywhere.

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

The design system, in Italian, is in [`DESIGN.md`](DESIGN.md).

## Built with

Vanilla JavaScript and CSS on Vite · GSAP · Cloudflare Pages Functions → Airtable · 189 Playwright end-to-end tests, configured for five device profiles (iPhone, small iPhone, Android, reduced motion, desktop), plus 47 unit tests. Written with **Claude Code** under my direction.

```bash
npm install
npm run dev                          # http://127.0.0.1:5173
node --test tests/unit/*.test.mjs    # unit tests
npm run test:e2e                     # Playwright
```

Without `VITE_RSVP_ENDPOINT` the reply form runs as a demo and keeps nothing.

<p align="center"><sub>Personal project by Federico Luigi D'Orsi · built for a real wedding, published with invented names and places</sub></p>
