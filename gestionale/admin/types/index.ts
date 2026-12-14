export type RsvpStatus = 'confermato' | 'declinato' | 'in_attesa'
export type StatoPagamento = 'da_pagare' | 'acconto_versato' | 'saldato'
export type ShoppingStato = 'da_ordinare' | 'ordinato' | 'in_lavorazione' | 'pronto' | 'consegnato'
export type DeliverableStatus = 'ideazione' | 'design' | 'sviluppo' | 'produzione' | 'completato'
// stesse opzioni del campo «Gruppo» in Airtable (senza typecast un valore diverso fa fallire il salvataggio)
export type GruppoGuest = "famiglia Cognome" | 'famiglia Cognome' | 'amici' | 'lavoro' | 'altro'
export type SpesaStato = 'da_pagare' | 'pagato'

export interface AirtableRecord<T = Record<string, unknown>> {
  id: string
  fields: T
  createdTime: string
}

export interface Guest {
  id: string
  nome: string
  cognome: string
  gruppo: GruppoGuest
  rsvp_status: RsvpStatus
  n_persone: number
  allergie: string | null
  note: string | null
  rsvp_link_ids: string[]
  nucleo_ids: string[]
  tavolo_ids: string[]
}

export interface Nucleo {
  id: string
  cognome_riferimento: string
  n_componenti: number
  n_bomboniere: number
  tipo_bomboniera: string | null
  note: string | null
  invitati_ids: string[]
  /** somma di «N Persone» degli invitati, calcolata in Airtable (campo «Persone») */
  persone: number
  /** codice del link personale; vuoto = niente invito (es. gli sposi) */
  token: string | null
  /** invito già mandato o risposta già arrivata: il nucleo non si cancella */
  invitato: boolean
}

export type FormaTavolo = 'tondo' | 'rettangolare'

export interface Tavolo {
  id: string
  nome: string
  capienza: number
  note: string | null
  pos_x: number | null
  pos_y: number | null
  forma: FormaTavolo
}

export interface Fornitore {
  id: string
  nome: string
  categoria: string
  contatto: string | null
  servizio: string | null
  preventivo: number
  acconto_pagato: number
  data_acconto: string | null
  data_scadenza_saldo: string | null
  stato_pagamento: StatoPagamento
  note: string | null
  budget_categoria_ids: string[]
}

export interface ShoppingItem {
  id: string
  nome: string
  categoria: string
  quantita: number
  stato: ShoppingStato
  data_consegna_prevista: string | null
  costo: number | null
  prezzo_unitario: number | null
  da_personalizzare: boolean
  note: string | null
  fornitore_ids: string[]
}

export interface BudgetCategoria {
  id: string
  nome: string
  budget_allocato: number
  colore: string
}

export interface BudgetStats {
  categoria: BudgetCategoria
  speso: number
  acconti: number
  impegnato: number
}

export interface Deliverable {
  id: string
  nome: string
  categoria: string
  status: DeliverableStatus
  priorita: number
  note: string | null
  descrizione: string | null
  data_scadenza: string | null
}

export interface Spesa {
  id: string
  descrizione: string
  importo: number
  quantita: number
  prezzo_unitario: number | null
  data: string | null
  stato: SpesaStato
  categoria: string
  note: string | null
  fornitore_ids: string[]
  acquisto_ids: string[]
}

export type RispostaNucleo = 'confermato' | 'declinato' | 'parziale' | 'in_attesa'

/** Un nucleo con stato dell'invito WhatsApp e della risposta (sezione /inviti). */
export interface NucleoInvito {
  id: string
  cognome_riferimento: string
  token: string
  n_persone: number
  inviato_il: string | null
  inviato_da: string | null
  risposta: RispostaNucleo
  persone_confermate: number
  persone_declinate: number
  risposta_il: string | null
}

export interface InvitiResponse {
  nuclei: NucleoInvito[]
  messaggio: string
}
