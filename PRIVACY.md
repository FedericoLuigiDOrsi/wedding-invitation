# Privacy check

Goal: nothing in this repository points to real people. It starts from a fresh git history, without the history of the private originals.

## What was removed or replaced

| Category | Treatment |
|---|---|
| Names of the couple and their families | Invented: Arturo Bellini and Kira Moreau, with the same initials so the A K seal still works. Guest names in the admin data are invented |
| Date | A made-up Saturday, 22 May 2027; the calendar circle moves with it |
| Places | Invented church and villa, address and town (Chiesa di Santa Lucia al Colle, Villa Le Ginestre, Valleverde). The illustrations of the buildings are the real ones, kept on purpose |
| Domains and public addresses | None; the site runs in demo mode and sends no replies |
| Airtable ids | `appDEMOwedding001`, `tblDEMO…`, `fldDemo…` |
| Personal codes, phone numbers, emails | Placeholders such as `ABC123` |
| Portrait of the couple, social preview image, music | Not included (real faces, names, copyright) |
| Agent folders, environment files, build output, working notes | Not copied |

## What was never in the repository

Keys, tokens and passwords: the originals use environment variables. The admin password in the demo is the literal `demo` and only works against the local mock.

## How to re-check

The list of real terms (names, places, addresses, dates in every format, database ids) is not in this repository. Keep it in a local file, one term per line, and search the working tree and the history:

```bash
grep -rIiF -f termini.txt . --exclude-dir=.git --exclude-dir=node_modules
git log --all -p | grep -iF -f termini.txt
```

Residual risk: the illustrations are recognisable buildings, and the template and docs describe the real project's structure. Both choices were made on purpose by the author.
