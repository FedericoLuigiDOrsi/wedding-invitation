<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/chapter-06-dark.svg">
  <img src="../assets/chapter-06-light.svg" alt="Chapter 6: How I build it" width="100%">
</picture>

<sub>🏠 [Index](../README.md) · ← [5. Admin](05-admin.md) · → [7. Results](07-results-and-limits.md)</sub>

I started with no background in how a website is structured or in GSAP. Method: build one real thing with a real deadline and study only what the next step needs. Claude Code and Codex wrote code under rules I fixed in [`AGENTS.md`](../AGENTS.md); I decided, checked and corrected.

## Rules that did the work
1. **One writer.** Only the builder agent edits files; the others produce findings, not patches.
2. **Tokens only** from `tokens.css`; a script enforces it.
3. **Never touch specs, tests or baselines during implementation.** If a requirement is impossible or contradictory: stop and report.
4. **Only `transform` and `opacity`** to animate; no global smooth scroll.
5. **The intro never blocks**; the content is visible if the script fails.
6. **One task at a time**; each closes by citing requirement ids and the checks run.
7. **No secrets in the repo.**

## Specify before drawing
`specs/NARRATIVA-SCROLL.md` (the map of moments and a style bible) was written before the scene code. `SPEC.md` has requirement ids (`INV-INTRO-003` and so on), `ACCEPTANCE.md` says what "done" means, `traceability.json` maps each id to tests.

## Learn by doing: the path
HTML says what is there, CSS how it looks, JavaScript and GSAP how it moves, assets how good it looks, functions where the data goes, deploy how it reaches a phone. Each step has an exercise in this repo.

1. **Semantic HTML.** Read `index.html` top down. Exercise: remove all JavaScript and check the page still reads.
2. **CSS and mobile layout.** Read `main.css`: flexbox, grid, `clamp()`, media queries. Exercise: change a colour in `tokens.css` and watch the whole page follow.
3. **JavaScript basics.** `copy.js` and `config.js` are the simplest files. Exercise: add a language in `lingue/` and make `tests/unit/copy.test.mjs` pass.
4. **GSAP, tweens and timelines.** Read `hero-intro.js` (45 lines) before `intro.js` (293). Exercise: change a duration and an easing in the tokens.
5. **ScrollTrigger.** `journey.js` and `map-scene.js`: a path drawn by scroll with `stroke-dashoffset`. Exercise: move a piece with the editor (`npm run editor`).
6. **Accessibility and performance.** `motion-budget.js`, the reduced-motion version, the skip button, Playwright and Lighthouse.
7. **Data.** `functions/api/rsvp.js`: validation, bot trap, errors. Exercise: write a test with a one-character name in `tests/unit/rsvp-function.test.mjs`.
8. **Rebuild an animation seen elsewhere**, with the same discipline: only `transform` and `opacity`, and a way to stop it.

## What guiding an agent teaches
- Short written rules beat long prompts: `AGENTS.md` says what not to do.
- A requirement without a test is not finished; mapping ids to tests forces you to say what "done" means.
- Specify before drawing.
- Phone and zero budget change the choices: no heavy library, local fonts, WebP, an intro that never blocks.

<sub>← [5. Admin](05-admin.md) · → [7. Results](07-results-and-limits.md)</sub>
