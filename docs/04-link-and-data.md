<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/chapter-04-dark.svg">
  <img src="../assets/chapter-04-light.svg" alt="Chapter 4: The personal link and the data" width="100%">
</picture>

<sub>🏠 [Index](../README.md) · ← [3. Layers](03-layers.md) · → [5. Admin](05-admin.md)</sub>

## The personal link

Each family has a `Token` in the Airtable table **Nuclei**: six uppercase letters and digits, generated in bulk, never edited by hand. The link sent on WhatsApp is the site address plus `?i=CODE`.

<img src="../assets/fig-1-link.svg" alt="Anatomy of the personal link." width="100%">

The code is the only credential. It protects nothing secret: it gives the family name, the number of people and the last answer of that family. Without a code, or with a wrong one, the site works the same with the generic form, and an answer with an unknown code is still saved, unlinked, so no RSVP is lost. The browser checks the format, the server checks it again.

## The three functions

| Endpoint | Method | What it does |
|---|---|---|
| `/api/nucleo?i=CODE` | GET | Tells the site who the invitation is for: family name, number of people, earlier answer if any. `404` for an unknown code. With `&rapido=1` it answers with name and people only (one Airtable read) so the envelope can write the name fast |
| `/api/rsvp` | POST | Validates and saves the answer, links the row to the family's guests and updates their status |
| `/api/album` | GET | Returns the shared album link only when unlocked; public cache for 60 seconds |

<img src="../assets/fig-2-sequence.svg" alt="Sequence of an answer." width="100%">

### Validation in `/api/rsvp`
- Name from 2 to 120 characters; presence only `yes` or `no`.
- People from 1 to 120 if coming, 0 if not; children between 0 and the number of people.
- Allergies up to 1000 characters, message up to 2000.
- A hidden field named `website` as a bot trap: if filled, the function says ok and writes nothing.
- No external dependency: only `fetch` to the Airtable REST API.

### When something fails
- Airtable does not answer while looking for the earlier answer: `502`, the guest can retry.
- The answer row is saved but the status update of guests fails: the guest must **not** send again; the error is ignored on purpose, the RSVP row stays the source.
- Reading the earlier answer fails in `/api/nucleo`: the site shows an empty form, and the next send still updates the right row.

## The data

<img src="../assets/fig-3-data.svg" alt="Data model." width="100%">

One answer row can link every member of a family, because the whole family answers together. The field `RSVP Link` on guests is the automatic inverse of the link `Invitati` on answers: it is the road the server walks to find "the answer of this family".

## Limits worth knowing
- Status is **per family**, not per person: if a family of four confirms "three people", all four guests show `confirmed`; the real number is in the answer row.
- Opening the link without answering leaves no trace (no open tracking).
- Every edit overwrites the previous row: no version history.
- The status update touches at most 10 guests per family, and the lookup reads at most 50 guests and 50 answer rows.
- The code is a weak credential on purpose (zero budget, low risk). Someone who guesses it could read or change one family's answer. No attempt limit is implemented; a Cloudflare rate-limit rule is the first thing to evaluate.
- No cookies and no analytics in the code.

<sub>← [3. Layers](03-layers.md) · → [5. Admin](05-admin.md)</sub>
