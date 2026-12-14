<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/chapter-07-dark.svg">
  <img src="../assets/chapter-07-light.svg" alt="Chapter 7: Results and limits" width="100%">
</picture>

<sub>🏠 [Index](../README.md) · ← [6. How I build it](06-how-i-build.md) · A [Anatomy](anatomia/index.html)</sub>

## Numbers and where they come from

<img src="../assets/fig-9-quality.svg" alt="38 requirement ids, 223 test cases, 47 unit tests passing, five Playwright profiles, three Lighthouse gates, 31 admin tests." width="100%">

| Claim | Value | Source |
|---|---|---|
| Layers | 7 | [chapter 3](03-layers.md) |
| Requirement ids mapped to tests | 38 | unique ids in `tests/traceability.json`, counted on 14 Dec 2026 |
| Test cases in the invitation | 223 | `test(` calls in `tests/` (unit and Playwright), counted in source, not run here |
| Unit tests run in this repository | 47 of 47 pass | `node --test tests/unit/*.test.mjs`, 14 Dec 2026 |
| Admin tests run in this repository | 31 of 31 pass | `npm test` in `gestionale/admin`, 14 Dec 2026 |
| Playwright, Android profile | 170 passed, 19 skipped | `npx playwright test --project=android-chromium`, 14 Dec 2026 |
| Server code | 178 lines | `functions/` including the shared module |
| Languages | 3 (IT, EN, ES) | `src/copy.js`, `src/lingue/` |
| Weight gate | 700 KB | `lighthouserc.cjs` |

## What this repository does not show
- **The real invitation.** Names, date, places and the personal codes are invented; the illustrations of the church and the villa are real, so the look can be judged. The printed original and the guest list stay private.
- **Lighthouse.** The three gates are configured in `lighthouserc.cjs` and were not run for this copy.
- **Playwright on every profile.** The suite was run on the Android profile on 14 Dec 2026: 170 passed, 19 skipped, 0 failed. The other four profiles (two iPhone sizes, reduced motion, desktop) are configured and were not run.
- **Production behaviour.** No live Airtable base, no deployment, no real guests. The admin screenshots come from a small mock of the Airtable API (`gestionale/mock-airtable`).

## What is not done
- Open tracking and per-person status (status is per family).
- Attempt limits on the personal code.
- Per-user accounts and rate limiting in the admin.
- Version history of answers.

<sub>← [6. How I build it](06-how-i-build.md) · 🏠 [Index](../README.md)</sub>
