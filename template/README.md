# Invitation template

A single self-contained page (`index.html`, no build step, no dependencies) that shows the shape of the real invitation with placeholder content: envelope intro with a skip button, hero, live countdown, programme, places with map buttons, an `.ics` calendar download, a personal link and an RSVP form.

**Try it:** open `index.html` in a browser, or serve the folder (`python3 -m http.server`). Personal link demo: `index.html?i=ABC123` greets "Example family" and pre-fills 3 people.

## Make it yours

Everything personal lives in two places, both in `index.html`:

1. `:root { … }` at the top of the `<style>` block: colours, fonts, spacing, timings.
2. `const CONFIG = { … }` at the top of the script: names, initials, date and time, programme, places, personal links and the RSVP endpoint.

`rsvpEndpoint` is empty by default, so the form runs in demo mode and nothing leaves the page. Set it to a URL that accepts a JSON `POST` to collect answers. In the real system that URL is a serverless function that validates the token and writes to Airtable (see `docs/04-link-and-data.md`).

## What it keeps from the real project

- The intro never blocks: skip button, content readable without JavaScript.
- Only `opacity` and `transform` are animated, and `prefers-reduced-motion` turns motion off.
- The personal link is a short code checked by format before use.
- A hidden honeypot field catches simple bots.

## What it leaves out on purpose

The scroll-driven narrative (GSAP), the wax seal canvas, the audio, the real server functions and the admin. Those are in `invito/` and `gestionale/`.
