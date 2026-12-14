// Minimal in-memory stand-in for the Airtable REST API, with invented data.
// Run: node --experimental-strip-types gestionale/mock-airtable/server.mjs   (port 4010)
// Then start the admin with AIRTABLE_API_URL=http://localhost:4010/v0 AIRTABLE_TOKEN=x AIRTABLE_BASE_ID=appXXXXXXXXXXXXXX ADMIN_PASSWORD=demo
import http from 'node:http'
import { TABLES as T, FIELDS as F } from '../admin/lib/airtable-schema.ts'

const db = {}                       // tableId -> Map(recordId -> {id, fields})
let seq = 0
const add = (table, fields) => { const id = 'rec' + String(++seq).padStart(14, '0'); (db[table] ??= new Map()).set(id, { id, fields, createdTime: '2027-01-01T00:00:00.000Z' }); return id }
const iso = (d) => new Date(Date.now() + d * 864e5).toISOString()
const day = (d) => iso(d).slice(0, 10)

// budget categories
const cat = {}
for (const [n, b, c] of [['Ricevimento', 14000, '#CC0000'], ['Fiori e allestimento', 3500, '#B9AE98'], ['Foto e video', 4000, '#0D0D0D'], ['Abiti', 4000, '#E8D9C0'], ['Carta e stampa', 1500, '#8A8172']])
  cat[n] = add(T.BUDGET_CATEGORIE, { [F.BUDGET_CATEGORIE.NOME]: n, [F.BUDGET_CATEGORIE.BUDGET_ALLOCATO]: b, [F.BUDGET_CATEGORIE.COLORE]: c })

// suppliers
const forn = {}
for (const [n, c, s, p, a, da, sc, st] of [
  ['Villa Le Ginestre', 'Ricevimento', 'Sala, cena, bevande', 8200, 2000, -60, 40, 'acconto_versato'],
  ['Fiorista Esempio', 'Fiori e allestimento', 'Bouquet e tavoli', 2100, 600, -30, 20, 'acconto_versato'],
  ['Studio Foto Esempio', 'Foto e video', 'Servizio completo', 2800, 800, -90, 55, 'acconto_versato'],
  ['Atelier Esempio', 'Abiti', 'Abito e modifiche', 3200, 3200, -120, 0, 'saldato'],
  ['Tipografia Esempio', 'Carta e stampa', 'Partecipazioni', 650, 0, 0, 7, 'da_pagare'],
  ['Musica Esempio', 'Ricevimento', 'DJ e impianto', 900, 300, -20, 12, 'acconto_versato']])
  forn[n] = add(T.FORNITORI, { [F.FORNITORI.NOME]: n, [F.FORNITORI.CATEGORIA]: c, [F.FORNITORI.SERVIZIO]: s, [F.FORNITORI.PREVENTIVO]: p, [F.FORNITORI.ACCONTO_PAGATO]: a,
    [F.FORNITORI.DATA_ACCONTO]: a ? day(da) : undefined, [F.FORNITORI.DATA_SCADENZA_SALDO]: day(sc), [F.FORNITORI.STATO_PAGAMENTO]: st, [F.FORNITORI.BUDGET_CATEGORIA]: [cat[c]] })

// expenses
for (const [d, i, st, c, f, dd] of [['Acconto sala', 2000, 'pagato', 'Ricevimento', 'Villa Le Ginestre', -60], ['Acconto fiorista', 600, 'pagato', 'Fiori e allestimento', 'Fiorista Esempio', -30],
  ['Acconto fotografo', 800, 'pagato', 'Foto e video', 'Studio Foto Esempio', -90], ['Abito', 3200, 'pagato', 'Abiti', 'Atelier Esempio', -120],
  ['Acconto DJ', 300, 'pagato', 'Ricevimento', 'Musica Esempio', -20], ['Saldo partecipazioni', 650, 'da_pagare', 'Carta e stampa', 'Tipografia Esempio', 7]])
  add(T.SPESE, { [F.SPESE.DESCRIZIONE]: d, [F.SPESE.IMPORTO]: i, [F.SPESE.STATO]: st, [F.SPESE.CATEGORIA]: c, [F.SPESE.FORNITORE]: [forn[f]], [F.SPESE.DATA]: day(dd) })

// shopping
for (const [n, c, q, s, cost, pers] of [['Partecipazioni', 'Carta', 120, 'in_lavorazione', 650, true], ['Bomboniere', 'Bomboniere', 60, 'ordinato', 480, true], ['Segnatavolo', 'Carta', 14, 'da_ordinare', 70, true],
  ['Candele', 'Allestimento', 40, 'pronto', 120, false], ['Libretti messa', 'Carta', 80, 'da_ordinare', 200, true], ['Cestini petali', 'Allestimento', 6, 'consegnato', 36, false]])
  add(T.SHOPPING_ITEMS, { [F.SHOPPING_ITEMS.NOME]: n, [F.SHOPPING_ITEMS.CATEGORIA]: c, [F.SHOPPING_ITEMS.QUANTITA]: q, [F.SHOPPING_ITEMS.STATO]: s, [F.SHOPPING_ITEMS.COSTO]: cost,
    [F.SHOPPING_ITEMS.PREZZO_UNITARIO]: +(cost / q).toFixed(2), [F.SHOPPING_ITEMS.DA_PERSONALIZZARE]: pers, [F.SHOPPING_ITEMS.DATA_CONSEGNA_PREVISTA]: day(30) })

// deliverables
for (const [n, c, s, p, d] of [['Sito invito', 'Digitale', 'completato', 1, -10], ['Libretto messa', 'Stampa', 'design', 2, 25], ['Playlist ricevimento', 'Musica', 'ideazione', 3, 60],
  ['Segnatavolo', 'Stampa', 'sviluppo', 2, 30], ['Video di benvenuto', 'Digitale', 'produzione', 4, 45], ['Pianta tavoli', 'Organizzazione', 'sviluppo', 1, 20]])
  add(T.DELIVERABLES, { [F.DELIVERABLES.NOME]: n, [F.DELIVERABLES.CATEGORIA]: c, [F.DELIVERABLES.STATUS]: s, [F.DELIVERABLES.PRIORITA]: p, [F.DELIVERABLES.DATA_SCADENZA]: day(d) })

// tables
const tav = {}
for (const [n, cap, x, y, f] of [['Tavolo sposi', 8, 50, 14, 'rettangolare'], ['Tavolo 1', 8, 22, 40, 'tondo'], ['Tavolo 2', 8, 50, 46, 'tondo'], ['Tavolo 3', 8, 78, 40, 'tondo'], ['Tavolo 4', 6, 30, 76, 'tondo'], ['Tavolo 5', 6, 68, 76, 'tondo']])
  tav[n] = add(T.TAVOLI, { [F.TAVOLI.NOME]: n, [F.TAVOLI.CAPIENZA]: cap, [F.TAVOLI.POS_X]: x, [F.TAVOLI.POS_Y]: y, [F.TAVOLI.FORMA]: f, [F.TAVOLI.INVITATI]: [] })

// families, guests, answers
const fams = [
  ['Verdi', 'ABC123', 'IT', -9, 'Sposa', [['Marco', 'Verdi', 'famiglia Cognome', 'confermato', 'Tavolo 1'], ['Elena', 'Verdi', 'famiglia Cognome', 'confermato', 'Tavolo 1'], ['Sofia', 'Verdi', 'famiglia Cognome', 'confermato', 'Tavolo 1']], 'yes'],
  ['Bianchi', 'DEF456', 'IT', -9, 'Sposa', [['Paola', 'Bianchi', 'famiglia Cognome', 'confermato', 'Tavolo 1'], ['Luigi', 'Bianchi', 'famiglia Cognome', 'confermato', 'Tavolo 1']], 'yes'],
  ['Neri', 'GHJ789', 'IT', -8, 'Sposo', [['Anna', 'Neri', 'amici', 'declinato', 'Tavolo 2'], ['Carlo', 'Neri', 'amici', 'declinato', null]], 'no'],
  ['Gallo', 'KLM234', 'EN', -8, 'Sposo', [['Julia', 'Gallo', 'amici', 'confermato', 'Tavolo 2'], ['Tom', 'Gallo', 'amici', 'in_attesa', 'Tavolo 2']], null],
  ['Ferri', 'NPQ567', 'IT', -5, 'Sposa', [['Giulio', 'Ferri', 'lavoro', 'in_attesa', 'Tavolo 3'], ['Marta', 'Ferri', 'lavoro', 'in_attesa', 'Tavolo 3'], ['Lucia', 'Ferri', 'lavoro', 'in_attesa', 'Tavolo 3'], ['Piero', 'Ferri', 'lavoro', 'in_attesa', 'Tavolo 3']], null],
  ['Moretti', 'RST890', 'ES', null, null, [['Ana', 'Moretti', 'altro', 'in_attesa', null]], null],
  ['Costa', 'UVW123', 'IT', null, null, [['Dario', 'Costa', 'amici', 'in_attesa', null], ['Irene', 'Costa', 'amici', 'in_attesa', null]], null],
  ['Sala', 'XYZ456', 'IT', -2, 'Sposo', [['Nora', 'Sala', 'famiglia Cognome', 'confermato', 'Tavolo 4'], ['Pietro', 'Sala', 'famiglia Cognome', 'confermato', 'Tavolo 4'], ['Gaia', 'Sala', 'famiglia Cognome', 'confermato', 'Tavolo 4'], ['Leo', 'Sala', 'famiglia Cognome', 'confermato', 'Tavolo 4'], ['Rita', 'Sala', 'famiglia Cognome', 'confermato', 'Tavolo 4'], ['Enzo', 'Sala', 'famiglia Cognome', 'confermato', 'Tavolo 4'], ['Mia', 'Sala', 'famiglia Cognome', 'confermato', 'Tavolo 4']], 'yes'],
]
for (const [cogn, tok, lang, sentDay, by, guests, ans] of fams) {
  const nid = add(T.NUCLEI, { [F.NUCLEI.COGNOME_RIFERIMENTO]: cogn, [F.NUCLEI.N_COMPONENTI]: guests.length, [F.NUCLEI.N_BOMBONIERE]: 1, [F.NUCLEI.TIPO_BOMBONIERA]: 'Standard',
    [F.NUCLEI.TOKEN]: tok, [F.NUCLEI.LINGUA]: lang, [F.NUCLEI.INVITO_INVIATO_IL]: sentDay === null ? undefined : iso(sentDay), [F.NUCLEI.INVIATO_DA]: by ?? undefined, [F.NUCLEI.PERSONE]: guests.length, [F.NUCLEI.INVITATI]: [], [F.NUCLEI.RISPOSTE]: [] })
  const n = db[T.NUCLEI].get(nid)
  for (const [nome, c, g, st, tv] of guests) {
    const gid = add(T.INVITATI, { [F.INVITATI.NOME]: nome, [F.INVITATI.COGNOME]: c, [F.INVITATI.GRUPPO]: g, [F.INVITATI.RSVP_STATUS]: st, [F.INVITATI.N_PERSONE]: 1, [F.INVITATI.NUCLEO]: [nid], [F.INVITATI.TAVOLO]: tv ? [tav[tv]] : [] })
    n.fields[F.NUCLEI.INVITATI].push(gid); if (tv) db[T.TAVOLI].get(tav[tv]).fields[F.TAVOLI.INVITATI].push(gid)
  }
  if (ans) { const rid = add(T.RSVP, { [F.RSVP.NOME]: cogn, [F.RSVP.COGNOME]: cogn, [F.RSVP.PARTECIPA]: ans === 'yes', [F.RSVP.N_PERSONE]: ans === 'yes' ? guests.length : 0, [F.RSVP.DATA_RISPOSTA]: iso(-3), [F.RSVP.NUCLEO]: [nid], [F.RSVP.ORIGINE]: 'personale', [F.RSVP.STATO_REVISIONE]: 'approvato' }); n.fields[F.NUCLEI.RISPOSTE].push(rid) }
}
// open-mode answers waiting for approval
add(T.RSVP, { [F.RSVP.NOME]: 'Chiara', [F.RSVP.COGNOME]: 'Rizzi', [F.RSVP.PARTECIPA]: true, [F.RSVP.N_PERSONE]: 2, [F.RSVP.DATA_RISPOSTA]: iso(-1), [F.RSVP.ORIGINE]: 'aperto', [F.RSVP.STATO_REVISIONE]: 'da_approvare', [F.RSVP.OSPITI_DI]: 'sposa',
  [F.RSVP.PARTECIPANTI]: 'Chiara | Rizzi | adulto\nDavide | Rizzi | adulto | senza glutine', [F.RSVP.MESSAGGIO]: 'Non vediamo l’ora!' })
add(T.RSVP, { [F.RSVP.NOME]: 'Franco', [F.RSVP.COGNOME]: 'Fabbri', [F.RSVP.PARTECIPA]: true, [F.RSVP.N_PERSONE]: 3, [F.RSVP.DATA_RISPOSTA]: iso(-0.2), [F.RSVP.ORIGINE]: 'aperto', [F.RSVP.STATO_REVISIONE]: 'da_approvare', [F.RSVP.OSPITI_DI]: 'sposo',
  [F.RSVP.PARTECIPANTI]: 'Franco | Fabbri | adulto\nLidia | Fabbri | adulto\nTeo | Fabbri | bambino' })
add(T.APP_CONFIG, { [F.APP_CONFIG.KEY]: 'modalita_aperta', [F.APP_CONFIG.VALUE]: 'true' })

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); const parts = u.pathname.split('/').filter(Boolean)  // v0, base, table, [rec]
  const [, , table, rec] = parts; let body = ''
  req.on('data', (c) => (body += c)); req.on('end', () => {
    const send = (o, s = 200) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)) }
    const m = db[table]; if (!m) return send({ error: 'NOT_FOUND' }, 404)
    const clean = (r) => ({ ...r, fields: Object.fromEntries(Object.entries(r.fields).filter(([, v]) => v !== undefined)) })
    if (req.method === 'GET' && !rec) return send({ records: [...m.values()].map(clean) })
    if (req.method === 'GET') return m.has(rec) ? send(clean(m.get(rec))) : send({ error: 'NOT_FOUND' }, 404)
    const b = body ? JSON.parse(body) : {}
    if (req.method === 'POST') { const rows = b.records ?? [{ fields: b.fields }]; const out = rows.map((r) => m.get(add(table, r.fields))); return send(b.records ? { records: out } : out[0]) }
    if (req.method === 'PATCH') { const r = m.get(rec); if (!r) return send({ error: 'NOT_FOUND' }, 404); Object.assign(r.fields, b.fields); return send(clean(r)) }
    if (req.method === 'DELETE') { m.delete(rec); return send({ deleted: true, id: rec }) }
    send({}, 405)
  })
}).listen(4010, () => console.log('mock airtable on :4010'))
