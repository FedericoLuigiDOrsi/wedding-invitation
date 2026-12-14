<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/chapter-01-dark.svg">
  <img src="../assets/chapter-01-light.svg" alt="Chapter 1: Context and constraints" width="100%">
</picture>

<sub>🏠 [Index](../README.md) · → [2. Architecture](02-architecture.md)</sub>

## The job

A family wedding needed an invitation that people would actually open and answer. The paper invitation existed; the digital one had to carry the same look (watercolour peonies, a wax seal, a pale paper) and do what paper cannot: show a countdown, open the map, add the date to a calendar, and collect answers without a phone call per family.

## Constraints

| Constraint | Consequence |
|---|---|
| Guests open it from a chat link, on a phone | Mobile first, one page, small first paint (Lighthouse gate: 700 KB) |
| About 120 families, mixed ages | No login, no account: a personal link with a short code |
| Zero budget | No paid service or asset; fonts local; images WebP; no new dependency without a written proposal |
| The look is the point | Animation has to be rich, and it must never be the reason someone cannot read the date |
| One person builds it, with agents | Rules in `AGENTS.md`; every requirement has a test |

## What this rules out

- Full-page scroll hijacking and pinned sections in the parts that matter (the path moves with native scroll).
- An intro that traps the guest: "Skip to details" is always visible and the content appears within 1.5 s even if the script fails.
- Collecting data in the browser: the browser sends an answer and never holds a secret.
- Animating anything but `transform` and `opacity`.

## Two systems, one base

The **invitation** is for guests: static, public, fast. The **admin** is for the couple: private, dense, forgiving. They share one Airtable base and nothing else, so the public part stays small and the private part can grow.

<sub>→ [2. Architecture](02-architecture.md)</sub>
