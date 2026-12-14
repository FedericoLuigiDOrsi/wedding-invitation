/**
 * AIRTABLE SCHEMA — Matrimonio Demo
 * Base ID: appXXXXXXXXXXXXXX
 *
 * FONTE UNICA DI VERITÀ per tutti gli ID Airtable.
 * Verificato live via Metadata API il 2026-04-22.
 *
 * REGOLA: non usare mai nomi di campo nelle chiamate REST.
 * Usare sempre gli ID definiti qui. L'API viene chiamata con
 * returnFieldsByFieldId=true (vedi lib/airtable.ts).
 *
 * Per aggiornare: rieseguire lo script di verifica in scripts/sync-schema.sh
 * oppure chiamare: GET https://api.airtable.com/v0/meta/bases/appXXXXXXXXXXXXXX/tables
 */

// ─── BASE ────────────────────────────────────────────────────────────────────

export const BASE_ID = 'appXXXXXXXXXXXXXX'

// ─── TABLE IDs ────────────────────────────────────────────────────────────────

export const TABLES = {
  RSVP:             'tblDemo0000000001', // Risposte invitati pubblici
  APP_CONFIG:       'tblDemo0000000002', // Configurazione dinamica (album, flag)
  INVITATI:         'tblDemo0000000003', // Lista ospiti
  NUCLEI:           'tblDemo0000000004', // Nuclei familiari → bomboniere
  TAVOLI:           'tblDemo0000000005', // Disposizione tavoli
  FORNITORI:        'tblDemo0000000006', // Fornitori e pagamenti
  SHOPPING_ITEMS:   'tblDemo0000000007', // Lista acquisti
  BUDGET_CATEGORIE: 'tblDemo0000000008', // Categorie budget
  DELIVERABLES:     'tblDemo0000000009', // Deliverable progetto
  SPESE:            'tblDemo0000000010', // Log spese
} as const

// ─── FIELD IDs ────────────────────────────────────────────────────────────────
// Formato: TABLES.<TABELLA>.<CAMPO_LOGICO> = '<fieldId>'
// Il nome del campo Airtable è indicato nel commento a fianco.

export const FIELDS = {

  // ── RSVP (tblDemo0000000001) ──────────────────────────────────────────────
  RSVP: {
    NOME:           'fldDemo0000000011', // "Nome"           singleLineText
    COGNOME:        'fldDemo0000000012', // "Cognome"        singleLineText
    PARTECIPA:      'fldDemo0000000013', // "Partecipa"      checkbox
    N_PERSONE:      'fldDemo0000000014', // "N° Persone"     number
    ALLERGIE:       'fldDemo0000000015', // "Allergie"       multilineText
    MESSAGGIO:      'fldDemo0000000016', // "Messaggio"      multilineText
    DATA_RISPOSTA:  'fldDemo0000000017', // "Data risposta"  dateTime
    INVITATI:       'fldDemo0000000018', // "Invitati"       link→Invitati (auto)
    NUCLEO:         'fldDemo0000000900', // "Nucleo"         link→Nuclei (scritto dal sito a ogni risposta)
    BAMBINI:        'fldDemo0000000019', // "Bambini"        number
    // link aperto (09/12/2026): risposte senza invito personale, entrano fra gli invitati solo dopo l'ok in sala d'attesa
    PARTECIPANTI:    'fldDemo0000000020', // "Partecipanti"    multilineText, una riga per persona: Nome | Cognome | adulto|bambino[ | allergie]
    OSPITI_DI:       'fldDemo0000000021', // "Ospiti di"       singleSelect sposo|sposa|entrambi
    TELEFONO:        'fldDemo0000000901', // "Telefono"        phoneNumber
    ORIGINE:         'fldDemo0000000022', // "Origine"         singleSelect personale|aperto
    STATO_REVISIONE: 'fldDemo0000000023', // "Stato revisione" singleSelect da_approvare|approvato|scartato
  },

  // ── APP CONFIG (tblDemo0000000002) ────────────────────────────────────────
  APP_CONFIG: {
    KEY:            'fldDemo0000000024', // "Key"            singleLineText
    VALUE:          'fldDemo0000000902', // "Value"          singleLineText
    DESCRIZIONE:    'fldDemo0000000025', // "Descrizione"    multilineText
    AGGIORNATO_IL:  'fldDemo0000000026', // "Aggiornato il"  dateTime
  },

  // ── INVITATI (tblDemo0000000003) ──────────────────────────────────────────
  INVITATI: {
    NOME:        'fldDemo0000000027', // "Nome"        singleLineText (primary)
    COGNOME:     'fldDemo0000000028', // "Cognome"     singleLineText
    GRUPPO:      'fldDemo0000000029', // "Gruppo"      singleSelect
    RSVP_STATUS: 'fldDemo0000000030', // "RSVP Status" singleSelect
    N_PERSONE:   'fldDemo0000000031', // "N Persone"   number
    ALLERGIE:    'fldDemo0000000032', // "Allergie"    multilineText
    NOTE:        'fldDemo0000000033', // "Note"        multilineText
    RSVP_LINK:   'fldDemo0000000903', // "RSVP Link"   link→RSVP
    NUCLEO:      'fldDemo0000000034', // "Nucleo"      link→Nuclei
    TAVOLO:      'fldDemo0000000904', // "Tavolo"      link→Tavoli
  },

  // ── NUCLEI (tblDemo0000000004) ────────────────────────────────────────────
  NUCLEI: {
    COGNOME_RIFERIMENTO: 'fldDemo0000000035', // "Cognome Riferimento" singleLineText (primary)
    N_COMPONENTI:        'fldDemo0000000036', // "N Componenti"        number
    N_BOMBONIERE:        'fldDemo0000000037', // "N Bomboniere"        number
    TIPO_BOMBONIERA:     'fldDemo0000000038', // "Tipo Bomboniera"     singleLineText
    NOTE:                'fldDemo0000000039', // "Note"                multilineText
    INVITATI:            'fldDemo0000000040', // "Invitati"            link→Invitati (auto)
    TOKEN:               'fldDemo0000000905', // "Token"               singleLineText (6 car., link personale)
    INVITO_INVIATO_IL:   'fldDemo0000000041', // "Invito inviato il"   dateTime Europe/Rome (vuoto = non inviato)
    INVIATO_DA:          'fldDemo0000000042', // "Inviato da"          singleLineText
    PERSONE:             'fldDemo0000000906', // "Persone"             rollup SUM(Invitati → N Persone), sola lettura
    RISPOSTE:            'fldDemo0000000907', // "Risposte"            link→RSVP (inverso di RSVP.Nucleo)
    LINGUA:              'fldDemo0000000908', // "Lingua"              singleSelect IT/EN/ES
  },

  // ── TAVOLI (tblDemo0000000005) ────────────────────────────────────────────
  TAVOLI: {
    NOME:     'fldDemo0000000043', // "Nome"     singleLineText (primary)
    CAPIENZA: 'fldDemo0000000044', // "Capienza" number
    NOTE:     'fldDemo0000000045', // "Note"     multilineText
    INVITATI: 'fldDemo0000000046', // "Invitati" link→Invitati (auto)
    POS_X:    'fldDemo0000000047', // "Pos X"    number (% della sala, 0-100)
    POS_Y:    'fldDemo0000000048', // "Pos Y"    number (% della sala, 0-100)
    FORMA:    'fldDemo0000000909', // "Forma"    singleSelect (tondo|rettangolare, vuoto = tondo)
  },

  // ── FORNITORI (tblDemo0000000006) ─────────────────────────────────────────
  FORNITORI: {
    NOME:                'fldDemo0000000910', // "Nome"                singleLineText (primary)
    CATEGORIA:           'fldDemo0000000049', // "Categoria"           singleSelect
    CONTATTO:            'fldDemo0000000050', // "Contatto"            singleLineText
    SERVIZIO:            'fldDemo0000000051', // "Servizio"            singleLineText
    PREVENTIVO:          'fldDemo0000000052', // "Preventivo"          currency
    ACCONTO_PAGATO:      'fldDemo0000000053', // "Acconto Pagato"      currency
    DATA_ACCONTO:        'fldDemo0000000054', // "Data Acconto"        date
    DATA_SCADENZA_SALDO: 'fldDemo0000000055', // "Data Scadenza Saldo" date
    STATO_PAGAMENTO:     'fldDemo0000000056', // "Stato Pagamento"     singleSelect
    NOTE:                'fldDemo0000000057', // "Note"                multilineText
    BUDGET_CATEGORIA:    'fldDemo0000000058', // "Budget Categoria"    link→Budget Categorie
    SHOPPING_ITEMS:      'fldDemo0000000059', // "Shopping Items"      link→Shopping Items (auto)
    SPESE:               'fldDemo0000000060', // "Spese"               link→Spese (auto)
  },

  // ── SHOPPING ITEMS (tblDemo0000000007) ────────────────────────────────────
  SHOPPING_ITEMS: {
    NOME:                   'fldDemo0000000061', // "Nome"                   singleLineText (primary)
    CATEGORIA:              'fldDemo0000000062', // "Categoria"              singleSelect
    QUANTITA:               'fldDemo0000000063', // "Quantità"               number
    STATO:                  'fldDemo0000000064', // "Stato"                  singleSelect
    DATA_CONSEGNA_PREVISTA: 'fldDemo0000000065', // "Data Consegna Prevista" date
    COSTO:                  'fldDemo0000000066', // "Costo"                  currency
    PREZZO_UNITARIO:        'fldDemo0000000067', // "Prezzo Unitario"        currency
    DA_PERSONALIZZARE:      'fldDemo0000000068', // "Da Personalizzare"      checkbox
    NOTE:                   'fldDemo0000000069', // "Note"                   multilineText
    FORNITORE:              'fldDemo0000000070', // "Fornitore"              link→Fornitori
    SPESE:                  'fldDemo0000000071', // "Spese"                  link→Spese (auto)
  },

  // ── BUDGET CATEGORIE (tblDemo0000000008) ──────────────────────────────────
  BUDGET_CATEGORIE: {
    NOME:            'fldDemo0000000072', // "Nome"            singleLineText (primary)
    BUDGET_ALLOCATO: 'fldDemo0000000073', // "Budget Allocato" currency
    COLORE:          'fldDemo0000000074', // "Colore"          singleLineText (#hex)
    FORNITORI:       'fldDemo0000000075', // "Fornitori"       link→Fornitori (auto)
  },

  // ── DELIVERABLES (tblDemo0000000009) ──────────────────────────────────────
  DELIVERABLES: {
    NOME:          'fldDemo0000000911', // "Nome"          singleLineText (primary)
    CATEGORIA:     'fldDemo0000000076', // "Categoria"     singleSelect
    STATUS:        'fldDemo0000000077', // "Status"        singleSelect
    PRIORITA:      'fldDemo0000000078', // "Priorità"      number (1=alta, 5=bassa)
    NOTE:          'fldDemo0000000079', // "Note"          multilineText
    DESCRIZIONE:   'fldDemo0000000080', // "Descrizione"   multilineText
    DATA_SCADENZA: 'fldDemo0000000081', // "Data Scadenza" date
  },

  // ── SPESE (tblDemo0000000010) ──────────────────────────────────────────────
  SPESE: {
    DESCRIZIONE:    'fldDemo0000000082', // "Descrizione"    singleLineText (primary)
    IMPORTO:        'fldDemo0000000083', // "Importo"        currency (totale)
    QUANTITA:       'fldDemo0000000084', // "Quantita"       number
    PREZZO_UNITARIO:'fldDemo0000000085', // "Prezzo Unitario"currency
    DATA:           'fldDemo0000000086', // "Data"           date
    STATO:          'fldDemo0000000912', // "Stato"          singleSelect (da_pagare|pagato)
    CATEGORIA:      'fldDemo0000000087', // "Categoria"      singleSelect
    NOTE:           'fldDemo0000000088', // "Note"           multilineText
    FORNITORE:      'fldDemo0000000089', // "Fornitore"      link→Fornitori
    ACQUISTO:       'fldDemo0000000090', // "Acquisto"       link→Shopping Items
  },

} as const
