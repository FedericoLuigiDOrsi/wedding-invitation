<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/chapter-02-dark.svg">
  <img src="../assets/chapter-02-light.svg" alt="Chapter 2: Architecture" width="100%">
</picture>

<sub>🏠 [Index](../README.md) · ← [1. Context](01-context.md) · → [3. Layers](03-layers.md)</sub>

## In one sentence

A static site, opened from WhatsApp, that reads and writes an Airtable base through three small server functions. The link of each family carries a six-character code: the only identity a guest has.

## The four parts

| Part | What it is | Where it lives | Who touches it |
|---|---|---|---|
| **Frontend** | One page of HTML, CSS and JS with GSAP, mobile first | Vite build, served by Cloudflare Pages | guests |
| **Functions** | Three endpoints, 178 lines with the shared module | `functions/`, Cloudflare Pages Functions | the frontend only |
| **Database** | One Airtable base | Airtable cloud | the functions (API), the admin app, the couple (Airtable UI) |
| **Hosting** | Cloudflare Pages, deploy from GitHub | Cloudflare | the author |

<img src="../assets/fig-0-overview.svg" alt="Overview of the system." width="100%">

**The rule behind all of it: the browser never talks to Airtable.** The token exists only as a secret of the Pages Functions. The frontend knows `/api/...` on its own domain and nothing else. Even if someone reads every byte the browser receives, there is no key in it.

## Why these tools

| Layer | Tool | Why this one |
|---|---|---|
| Data | Airtable | A person can read, filter and fix guest data without code |
| Public server | Cloudflare Pages Functions | Same domain as the site, no server to run |
| Animation | GSAP | One library, timelines I can stop and clean up; nothing else is needed |
| Build | Vite | Fast, plain HTML/CSS/JS, no framework for a single page |
| Admin | Next.js 14 + Tailwind 3 | Many pages, forms and lists: a framework pays off there, not on the invitation |

In n8n or Airtable terms: the static site is the form, the functions are the webhook with its checks, Airtable is the base, and the admin is an interface on the same base.

## Hosting and quality gates

Work goes by branch and pull request. Checks: Playwright end to end on five profiles (iPhone, small iPhone, Android, reduced motion, desktop), unit tests on the functions, Lighthouse gates (performance at least 0.90, accessibility at least 0.95, weight at most 700 KB), and a script that fails if a style value is written outside the tokens.

Full reference with every decision: [`specs/ARCHITETTURA.md`](../specs/ARCHITETTURA.md) (Italian).

<sub>← [1. Context](01-context.md) · → [3. Layers](03-layers.md)</sub>
