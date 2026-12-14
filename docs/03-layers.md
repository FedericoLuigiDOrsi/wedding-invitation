<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/chapter-03-dark.svg">
  <img src="../assets/chapter-03-light.svg" alt="Chapter 3: The seven layers" width="100%">
</picture>

<sub>🏠 [Index](../README.md) · ← [2. Architecture](02-architecture.md) · → [4. Link and data](04-link-and-data.md)</sub>

The invitation is one page, but inside it has seven stacked layers. Each has a job, a folder and a rule. Think of a house: content is the walls and rooms, style is paint and furniture, the scene is the pictures on the walls, motion is the wiring that turns lights on at the right moment, state is the doorbell, data is the cellar, quality is the inspection.

<img src="../assets/layers.svg" alt="The seven layers, stacked and exploded." width="100%">

Open the [interactive anatomy](anatomia/index.html) in a browser to click through them.

## 1 · Content: semantic HTML
`index.html`. Seven moments in the order a guest meets them: seal, countdown, date, map, places, programme with reply, closing. Every text carries `data-copy="key"` with Italian as fallback, so the page reads without script and in chat previews.
*Rule: the content is visible even if JavaScript fails (1.5 s timeout).*

## 2 · Style: tokens
`src/styles/tokens.css` (795 lines) is the only source of colours, spaces, durations and easings. The other CSS files use variables. `scripts/check-tokens.mjs` fails when it finds a hand-written value.
*Rule: tokens only from `tokens.css`.* Like keeping credentials in one n8n node instead of pasting them in every workflow.

## 3 · Scene: the illustrations
A library of pieces (flowers, branches, leaves, a butterfly), each cut out and placed by percentage. `hero-scene.js` and `flora.json` say where each piece goes; `tools/editor` is a small visual editor to drag them. The Python scripts in `tools/` cut and optimise the illustration sheets. In this repo the image files are coloured placeholders with the same proportions, so the layout shows but the art does not.
*Rule: positions in percent, so the scene follows every screen.*

## 4 · Motion: GSAP
`intro.js` (envelope and seal), `journey.js` and `map-scene.js` (the path that draws itself, the map), `motion-budget.js` (how many animations may run together). Only `transform` and `opacity`. "Skip to details" always visible. A static version for `prefers-reduced-motion`.
*Rule: every timeline can be stopped and cleaned up.*

## 5 · State and interaction
`nav.js` (menu), `rsvp-float.js` (floating button and form), `aperto.js` (open mode, for answers without a personal link), `copy.js` + `lingue/` (three languages, same keys, checked by a unit test), `variants.js` (graphic variants to compare live), `music.js`.
*Rule: all texts in one place.*

## 6 · Quality
`tests/unit` (functions), `tests/*.spec.js` (Playwright on virtual phones), visual test, Lighthouse, `traceability.json`. Requirements live in `specs/` with ids; each id has at least one test.
*Rule: a requirement without a test is not done.*

## 7 · Data
`functions/api/` and the shared `_lib/airtable.js`; see [chapter 4](04-link-and-data.md).
*Rule: no secret in the browser; every input validated twice.*

<sub>← [2. Architecture](02-architecture.md) · → [4. Link and data](04-link-and-data.md)</sub>
