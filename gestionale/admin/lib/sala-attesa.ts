import type { GruppoGuest } from '@/types'

// Logica pura della sala d'attesa (risposte dal link aperto): niente fetch, la prova `npm test` la carica così com'è.

export type OspitiDi = 'sposo' | 'sposa' | 'entrambi'
export type StatoRevisione = 'da_approvare' | 'approvato' | 'scartato'
export type AzioneSala = 'approva' | 'scarta' | 'ripristina'

export interface Partecipante { nome: string; cognome: string; bambino: boolean; allergie: string }

export interface RispostaAperta {
  id: string
  partecipa: boolean
  nome: string
  cognome: string
  partecipanti: Partecipante[]
  ospiti_di: OspitiDi | null
  telefono: string
  allergie: string
  messaggio: string
  /** «Data risposta», oppure la data di creazione della riga */
  data: string
  stato: StatoRevisione | null
  origine: 'personale' | 'aperto' | null
}

/** Una riga per persona: `Nome | Cognome | adulto|bambino[ | allergie]` (formato scritto dal sito, invito-showcase). */
export function leggiPartecipanti(testo: string): Partecipante[] {
  return testo.split('\n').filter((r) => r.trim()).map((riga) => {
    const [nome = '', cognome = '', tipo = '', ...resto] = riga.split('|').map((p) => p.trim())
    return { nome, cognome, bambino: tipo === 'bambino', allergie: resto.join(' ') }
  })
}

export function gruppoDa(ospiti: OspitiDi | null): GruppoGuest {
  return ospiti === 'sposo' ? "famiglia Cognome" : ospiti === 'sposa' ? 'famiglia Cognome' : 'altro'
}

/** Cosa crea «Aggiungi agli invitati». «Bambino» va nelle note: Invitati non ha un campo apposito. */
export function pianoApprovazione(r: RispostaAperta) {
  const persone = r.partecipanti.length
    ? r.partecipanti
    : [{ nome: r.nome, cognome: r.cognome, bambino: false, allergie: r.allergie }]
  const gruppo = gruppoDa(r.ospiti_di)
  return {
    nucleo: {
      cognome_riferimento: persone[0].cognome || persone[0].nome,
      n_componenti: persone.length,
      note: r.telefono ? `da link aperto · tel. ${r.telefono}` : 'da link aperto',
    },
    invitati: persone.map((p) => ({ nome: p.nome, cognome: p.cognome, gruppo, allergie: p.allergie, note: p.bambino ? 'Bambino' : '' })),
  }
}

/** Solo `da_approvare` va in attesa: le risposte vecchie (senza stato) restano fuori. Più recenti prima. */
export function dividi(righe: RispostaAperta[]) {
  const recenti = [...righe].sort((a, b) => b.data.localeCompare(a.data))
  return {
    attesa: recenti.filter((r) => r.stato === 'da_approvare'),
    declinate: recenti.filter((r) => r.origine === 'aperto' && !r.partecipa),
  }
}

const DA: Record<AzioneSala, StatoRevisione> = { approva: 'da_approvare', scarta: 'da_approvare', ripristina: 'scartato' }
export const DOPO: Record<AzioneSala, StatoRevisione> = { approva: 'approvato', scarta: 'scartato', ripristina: 'da_approvare' }

export function transizioneValida(stato: string | null, azione: string): boolean {
  return Object.hasOwn(DA, azione) && DA[azione as AzioneSala] === stato
}

/** Cancella in ordine inverso ciò che un'approvazione fallita ha creato; restituisce gli ID che non è riuscita a togliere. */
export async function annullaCreati(
  creati: { tabella: string; id: string }[],
  elimina: (tabella: string, id: string) => Promise<void>,
): Promise<string[]> {
  const rimasti: string[] = []
  for (const c of [...creati].reverse()) {
    try { await elimina(c.tabella, c.id) } catch { rimasti.push(c.id) }
  }
  return rimasti
}
