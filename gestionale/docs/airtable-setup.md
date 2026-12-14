# Setup Airtable

## 1. Crea un account Airtable
Vai su [airtable.com](https://airtable.com) e crea un account gratuito.

## 2. Duplica il template base
Clicca il link per duplicare la base già configurata con tutte le tabelle:
> Link template da aggiungere dopo il primo deploy

In alternativa, crea una nuova base e ricrea le tabelle seguendo lo schema in `AIRTABLE_SCHEMA.md`.

## 3. Ottieni il Personal Access Token
1. Vai su [airtable.com/create/tokens](https://airtable.com/create/tokens)
2. Crea un nuovo token con i permessi: `data.records:read`, `data.records:write`
3. Aggiungi la tua base Matrimonio ai permessi del token
4. Copia il token (inizia con `pat...`)

## 4. Trova il Base ID
1. Apri la tua base su Airtable
2. Guarda l'URL: `https://airtable.com/appXXXXXXXXXXXXXX/...`
3. Copia la parte che inizia con `app`

## 5. Configura le variabili ambiente
Copia `.env.example` in `webapp/.env.local` e `admin/.env.local`:
```env
AIRTABLE_TOKEN=pat...
AIRTABLE_BASE_ID=app...
ADMIN_PASSWORD=la_tua_password_sicura
```

## Tabelle necessarie
Lo schema completo è documentato in `AIRTABLE_SCHEMA.md`. Le tabelle principali sono:
- **Invitati** — lista ospiti con stato RSVP
- **Nuclei** — famiglie per le bomboniere
- **Tavoli** — assegnazione posti
- **Fornitori** — vendor e budget
- **Spese** — log spese
- **Shopping Items** — checklist acquisti
- **Budget Categorie** — categorie di spesa
- **Deliverables** — tracker progetti
- **RSVP** — risposte ospiti dalla webapp pubblica
- **App Config** — configurazione dinamica (album, ecc.)
