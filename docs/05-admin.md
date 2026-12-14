<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/chapter-05-dark.svg">
  <img src="../assets/chapter-05-light.svg" alt="Chapter 5: The admin" width="100%">
</picture>

<sub>🏠 [Index](../README.md) · ← [4. Link and data](04-link-and-data.md) · → [6. How I build it](06-how-i-build.md)</sub>

Two Next.js 14 apps on the same Airtable base, both in [`gestionale/`](../gestionale). The guest page is small. The admin is where most of the product lives: nine sections, eleven API routes, one shared data model.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/stats-admin-dark.svg">
  <img src="../assets/stats-admin-light.svg" alt="Admin in numbers: 9 sections, 11 routes, 31 tests, 30 second refresh." width="100%">
</picture>


## The admin, running

Real screens of the admin, running locally against a small stand-in for Airtable with invented data ([`gestionale/mock-airtable`](../gestionale/mock-airtable)). Names, amounts and dates are made up; the interface is the real one.

| | |
|---|---|
| <img src="screens/admin-01-dashboard.png" alt="Overview: alerts, answers, budget, countdown."> **Overview.** Alerts, answers and budget at a glance. | <img src="screens/admin-03-inviti.png" alt="Invitations: families with personal link, sending and answer status."> **Invitations.** One row per family, sent and answered. |
| <img src="screens/admin-04-tavoli.png" alt="Tables: floor plan with seats and warnings."> **Tables.** Floor plan; table 4 is over capacity (7 of 6), warning in red. | <img src="screens/admin-06-budget.png" alt="Budget: committed total, monthly expenses, next deadlines, categories."> **Budget.** Committed against allocated, monthly spend, deadlines. |
| <img src="screens/admin-02-invitati.png" alt="Guests list."> **Guests.** Filters, edit, waiting room. | <img src="screens/admin-05-bomboniere.png" alt="Party favours boards."> **Party favours.** Families as boards. |
| <img src="screens/admin-07-fornitori.png" alt="Suppliers and expenses."> **Suppliers and expenses.** Quote, deposit, balance deadline. | <img src="screens/admin-08-shopping.png" alt="Shopping list by state."> **Shopping.** One click moves a purchase forward. |
| <img src="screens/admin-09-attivita.png" alt="Deliverables by stage."> **Deliverables.** From idea to completed. | |

## Guest page: `gestionale/webapp`
A page by token (`invito/[token]`) with the invitation text, countdown, programme, locations, album and the answer form. One config file (`config/wedding.config.ts`) holds names, date, places and which sections are on.

## Admin: `gestionale/admin` at a glance
The navigation has two groups. **The wedding**: Overview, Invitations, Guests, Tables, Party favours. **Organisation**: Deliverables, Shopping, Suppliers and expenses, Budget.

<img src="../assets/fig-4-admin.svg" alt="The nine admin sections in two groups, all reading one Airtable base through eleven API routes." width="100%">

Across all sections:
- **Command palette** with Ctrl or Cmd + K: quick actions (prepare an invitation, add a guest, a supplier, a purchase), arrow keys and Enter.
- **Always fresh.** A polling hook re-reads Airtable every 30 seconds by default, and a freshness label says how old the screen is.
- **Instant edits.** `useDatiLocali` keeps a local copy that changes at every gesture. Polling pauses during a gesture or a save in flight, and a remote value older than the save is discarded.
- **Signed session.** A cookie with a signed session and an expiry; the password stays on the server.

## The wedding

### Overview (`/dashboard`)
Countdown, answers, budget and urgent tasks in one screen.

### Guests (`invitati`)
List with filters (all, confirmed, waiting, declined, to chase), edit, CSV export and deadline urgency. Each guest has a state; the family state is derived from them (next section).

### Invitations (`inviti`)
Families with their personal link. Filters: to invite, sent, answered, waiting. You choose the sender, copy the link, or open WhatsApp with a message built from a template (`{link}` is replaced). Opening WhatsApp does not change the status; there is a "fix the status" action for the manual cases. A summary shows total, sent, to send, answers, people invited, confirmed and declined, and who to chase.

**How the answer of a family is decided.** The website answer wins: "yes" counts the people given, "no" counts the whole family. With no website answer, the hand-set states of the guests decide: waiting, partial, confirmed or declined.

### Waiting room (`sala-attesa`)
When the invitation is in open mode, answers can arrive without a personal link. They land in a waiting room: approve, discard or restore. The names are parsed from one line (`Name | Surname | adult or child | allergies`), and approving creates the guests with a rollback (`annullaCreati`) if something fails halfway.

<img src="../assets/fig-5-invites.svg" alt="Lifecycle of a family from to-invite to answered, and the waiting room with approve, discard and restore." width="100%">

### Tables (`tavoli`)
A floor plan with round and rectangular tables, positions saved as `pos_x` and `pos_y`, guests dragged onto seats. Four warnings are computed, not typed: a table over capacity, a family split across tables, a guest who declined still seated, a guest at two tables. Moving someone produces a ready-to-send text.

<img src="../assets/fig-6-tables.svg" alt="Floor plan with tables, seats and the four warnings." width="100%">

### Party favours (`bomboniere`)
Families as boards with the guests to give to each; a toggle between board and list, and an "Undo" for the last move.

## Organisation

### Budget
The dashboard says "tap an amount to edit it". It shows the committed total, monthly expenses, next deadlines (overdue or imminent) and, per category, committed against allocated in percent.

### Suppliers and expenses
A supplier has a quote, a deposit, the deposit date, the balance deadline and a state: to pay, deposit paid, settled. Expenses are to pay or paid. The deadlines feed the budget screen.

<img src="../assets/fig-7-money.svg" alt="Suppliers with quote, deposit and balance feeding expenses and the budget dashboard." width="100%">

### Shopping and deliverables
Purchases move one way by a click: to order, ordered, in progress, ready, delivered (with a "to personalise" flag). Deliverables go from idea to design, development, production, completed, with a priority (1 is high) and an overall progress bar.

<img src="../assets/fig-8-pipelines.svg" alt="Four pipelines: purchases, activities, supplier payment and family answer." width="100%">

## Design choices
- **Logic apart from the interface.** Pure functions (families, tables, invitations, session, waiting room) live in `admin/lib/` with 31 tests in `admin/tests/`, run by Node without a browser.
- **Derived, not typed.** Family state, table warnings, budget totals and urgency are computed from the records, so they cannot drift.
- **Reversible gestures.** Undo on party favours, rollback on the waiting room.
- **One schema file.** Table and field ids in `lib/airtable-schema.ts`; here they are placeholders (`tblDemo…`).
- **Known limits.** No rate limiting and no per-user accounts. The showcase manifest points to icons that were removed.

<sub>← [4. Link and data](04-link-and-data.md) · → [6. How I build it](06-how-i-build.md)</sub>
