import type { FormaTavolo, Guest, Nucleo, Tavolo } from '@/types'

// Logica pura della pianta dei tavoli: niente React, niente fetch (la prova `npm test` la carica così com'è).

const attivo = (g: Guest) => g.rsvp_status !== 'declinato'
const perNome = (a: Guest, b: Guest) =>
  a.cognome.localeCompare(b.cognome, 'it') || a.nome.localeCompare(b.nome, 'it')

/** Un tavolo per persona: se Airtable ne ha più di uno vale il primo. */
export function tavoloDi(g: Guest): string | null {
  return g.tavolo_ids?.[0] ?? null
}

export function persone(g: Guest): number {
  return Math.max(1, g.n_persone || 1)
}

export function occupati(tavoloId: string, ospiti: Guest[]): number {
  return ospiti.reduce((s, g) => (attivo(g) && tavoloDi(g) === tavoloId ? s + persone(g) : s), 0)
}

/** Tutti i collegati al tavolo, declinati in fondo perché vanno tolti a mano. */
export function seduti(tavoloId: string, ospiti: Guest[]): Guest[] {
  return ospiti
    .filter(g => tavoloDi(g) === tavoloId)
    .sort((a, b) => Number(!attivo(a)) - Number(!attivo(b)) || perNome(a, b))
}

export function daSistemare(ospiti: Guest[]): Guest[] {
  return ospiti
    .filter(g => attivo(g) && !tavoloDi(g))
    .sort((a, b) => Number(a.rsvp_status !== 'confermato') - Number(b.rsvp_status !== 'confermato') || perNome(a, b))
}

export interface Avvisi {
  tavoliOltre: Set<string>
  ospitiDivisi: Set<string>
  nucleiDivisi: Set<string>
  declinatiSeduti: Set<string>
  piuTavoli: Set<string>
}

export function avvisi(tavoli: Tavolo[], ospiti: Guest[]): Avvisi {
  const a: Avvisi = { tavoliOltre: new Set(), ospitiDivisi: new Set(), nucleiDivisi: new Set(), declinatiSeduti: new Set(), piuTavoli: new Set() }
  for (const t of tavoli) if (occupati(t.id, ospiti) > t.capienza) a.tavoliOltre.add(t.id)
  const perNucleo = new Map<string, Guest[]>()
  for (const g of ospiti) {
    if (g.tavolo_ids?.length > 1) a.piuTavoli.add(g.id)
    const t = tavoloDi(g)
    if (t && !attivo(g)) a.declinatiSeduti.add(g.id)
    const n = g.nucleo_ids?.[0]
    if (n && t && attivo(g)) perNucleo.set(n, [...(perNucleo.get(n) ?? []), g])
  }
  perNucleo.forEach((membri, n) => {
    if (new Set(membri.map(tavoloDi)).size < 2) return
    a.nucleiDivisi.add(n)
    membri.forEach(g => a.ospitiDivisi.add(g.id))
  })
  return a
}

export interface Sedia { x: number; y: number; oltre: boolean }

const DISTANZA_SEDIA = 18

export function misura(forma: FormaTavolo, posti: number): { w: number; h: number } {
  if (forma === 'rettangolare') return { w: Math.max(150, Math.ceil(posti / 2) * 34), h: 62 }
  const d = 112 + Math.max(0, posti - 12) * 8
  return { w: d, h: d }
}

/** Coordinate in px dal centro del tavolo, una sedia per posto più quelle oltre la capienza. */
export function sedie(forma: FormaTavolo, capienza: number, occupati: number): Sedia[] {
  const n = Math.max(capienza, occupati)
  const { w, h } = misura(forma, n)
  const lato = Math.ceil(n / 2)
  return Array.from({ length: n }, (_, i) => {
    const oltre = i >= capienza
    if (forma === 'tondo') {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2
      const r = w / 2 + DISTANZA_SEDIA
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, oltre }
    }
    const sotto = i >= lato
    const k = sotto ? i - lato : i
    const quanti = sotto ? n - lato : lato
    return { x: ((k + 0.5) / quanti) * w - w / 2, y: (sotto ? 1 : -1) * (h / 2 + DISTANZA_SEDIA), oltre }
  })
}

const CELLA_PX = 200

/** Griglia per n tavoli, un po' più larga che alta come la sala (16:10). */
function griglia(n: number) {
  const colonne = Math.max(1, Math.ceil(Math.sqrt(n * 1.6)))
  return { colonne, righe: Math.max(1, Math.ceil(n / colonne)) }
}

/** Larghezza minima della sala in px: ogni tavolo ha una cella di circa 200 px. */
export function larghezzaSala(n: number): number {
  const { colonne, righe } = griglia(n)
  return Math.max(820, colonne * CELLA_PX, Math.ceil((righe * CELLA_PX) / 0.625))
}

/**
 * Posizione in % della sala per ogni tavolo. Quelli mai spostati prendono, in ordine di id,
 * le celle della griglia che nessun tavolo già posizionato occupa.
 */
export function posizioni(tavoli: Tavolo[]): Record<string, { x: number; y: number }> {
  const { colonne, righe } = griglia(tavoli.length)
  const celle = Array.from({ length: colonne * righe }, (_, k) => ({
    x: Math.round((5 + ((k % colonne) + 0.5) * (90 / colonne)) * 10) / 10,
    y: Math.round((5 + (Math.floor(k / colonne) + 0.5) * (90 / righe)) * 10) / 10,
  }))
  const out: Record<string, { x: number; y: number }> = {}
  const fermi = tavoli.filter(t => t.pos_x != null && t.pos_y != null)
  fermi.forEach(t => { out[t.id] = { x: t.pos_x as number, y: t.pos_y as number } })
  const libere = celle.filter(c => !fermi.some(t =>
    Math.abs((t.pos_x as number) - c.x) < 45 / colonne && Math.abs((t.pos_y as number) - c.y) < 45 / righe))
  tavoli.filter(t => !(t.id in out)).sort((a, b) => (a.id < b.id ? -1 : 1))
    .forEach((t, i) => { out[t.id] = libere[i] ?? celle[celle.length - 1] })
  return out
}

/** Dove mettere un tavolo nuovo: la prima cella libera contando anche lui. */
export function posizioneNuovo(tavoli: Tavolo[]): { x: number; y: number } {
  const nuovo = { id: '\uffff', nome: '', capienza: 0, note: null, pos_x: null, pos_y: null, forma: 'tondo' } as Tavolo
  return posizioni([...tavoli, nuovo])[nuovo.id]
}

export function testoSpostamento(o: Guest, dest: Tavolo | null, ospitiDopo: Guest[], nuclei: Nucleo[]): { testo: string; avviso: boolean } {
  const parti = [`${o.nome} ${o.cognome} → ${dest ? dest.nome : 'da sistemare'}`]
  if (dest) {
    const n = occupati(dest.id, ospitiDopo)
    if (n > dest.capienza) parti.push(`${dest.nome} ha ${n} persone su ${dest.capienza} posti`)
    const nucleo = o.nucleo_ids?.[0]
    if (nucleo) {
      const quanti = new Set(ospitiDopo.filter(g => g.nucleo_ids?.[0] === nucleo && attivo(g) && tavoloDi(g)).map(tavoloDi)).size
      const nome = nuclei.find(x => x.id === nucleo)?.cognome_riferimento ?? o.cognome
      if (quanti > 1) parti.push(`${nome} ora è su ${quanti} tavoli`)
    }
  }
  return { testo: parti.join('. '), avviso: parti.length > 1 }
}
