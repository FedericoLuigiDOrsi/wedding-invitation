# Wedding Manager · Arturo & Kira

Area organizzazione del matrimonio del 22 maggio 2027. Next.js 14 / React 18, Tailwind 3, Base UI, Phosphor e Airtable.

## Sviluppo

```sh
npm ci
npm run dev
```

Configurare in `.env.local` (mai commetterlo):

```dotenv
ADMIN_PASSWORD=<password di accesso>
AIRTABLE_TOKEN=<token Airtable>
AIRTABLE_BASE_ID=<base Airtable>
```

I nomi delle tabelle e dei campi sono in `lib/airtable-schema.ts`. Il giorno del matrimonio e la scadenza RSVP sono in `config/wedding.config.ts`.

## Verifiche

```sh
npm run lint
npx tsc --noEmit
npm run build
```

Test sessioni (Node 22 con strip dei tipi):

```sh
npm test
```

## Design e audit

- [Direzione visiva e componenti](DESIGN.md)
- [Audit, interventi e questioni aperte](docs/AUDIT-REDESIGN.md)

Font locali e relative licenze sono in `public/fonts`. I dialog usano Base UI per semantica e gestione del focus. Non introdurre classi Tailwind 4: il progetto usa Tailwind 3.

La navigazione è definita in `components/layout/navigation.ts`. La ricerca usa `q` per aprire una sezione già filtrata; `new=1` apre il modulo di creazione.

## Accesso

Il cookie contiene una sessione firmata con scadenza. `ADMIN_PASSWORD` rimane esclusivamente lato server. L’adozione delle sessioni firmate invalida il precedente cookie costante: gli utenti dovranno accedere nuovamente. Rate limiting, account individuali e revoca selettiva richiedono un intervento separato.

Per la build e l’avvio di produzione:

```sh
npm run build
npm run start
```

## Inviti personali

La sezione `/inviti` riunisce i nuclei con link personale, lo stato dell’invio e quello della risposta. “Prepara invito” mostra il messaggio e il link WhatsApp; l’apertura di WhatsApp non modifica lo stato. L’organizzatore registra l’invio al ritorno attraverso il comando esplicito nel dettaglio. Il mittente è una preferenza operativa, non l’identità autenticata dell’utente.
