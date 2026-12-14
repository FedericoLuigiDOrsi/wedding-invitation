import type { NucleoInvito, RispostaNucleo, RsvpStatus } from '@/types'

export const INVITO_BASE_URL = 'https://invito-showcase.pages.dev/?i='

export const MESSAGGIO_INVITO_DEFAULT =
  'Ciao! Arturo e Kira si sposano il 22 maggio 2027 e ci tengono ad averti con loro. ' +
  'Qui trovi il loro invito con tutti i dettagli: {link}\n' +
  'Puoi confermare la tua presenza direttamente dal link, entro il 22 marzo.'

export const MITTENTI = ['Sposa', 'l’autore', 'Sposo'] as const

// Stesso formato del sito (?i= + 6 caratteri A-Z 0-9), senza lettere e cifre che si confondono (I L O 0 1)
export const TOKEN_RE = /^[A-Z0-9]{6}$/
const ALFABETO_TOKEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export function nuovoToken(usati: Set<string>): string {
  for (;;) {
    const byte = crypto.getRandomValues(new Uint8Array(6))
    const t = Array.from(byte, (b) => ALFABETO_TOKEN[b % ALFABETO_TOKEN.length]).join('')
    if (!usati.has(t)) return t
  }
}

export function linkInvito(token: string): string {
  return INVITO_BASE_URL + encodeURIComponent(token)
}

export function testoMessaggio(template: string, token: string): string {
  const link = linkInvito(token)
  return template.includes('{link}') ? template.split('{link}').join(link) : `${template}\n${link}`
}

export function whatsappUrl(template: string, token: string): string {
  return 'https://wa.me/?text=' + encodeURIComponent(testoMessaggio(template, token))
}

export type FiltroInviti = 'tutti' | 'da_invitare' | 'inviato' | 'risposto' | 'in_attesa'

export function haRisposto(n: NucleoInvito): boolean {
  return n.risposta !== 'in_attesa'
}

export function filtraNuclei(nuclei: NucleoInvito[], filtro: FiltroInviti, ricerca: string): NucleoInvito[] {
  const q = ricerca.trim().toLowerCase()
  return nuclei
    .filter((n) => {
      if (q && !n.cognome_riferimento.toLowerCase().includes(q)) return false
      switch (filtro) {
        case 'da_invitare': return !n.inviato_il
        case 'inviato': return !!n.inviato_il
        case 'risposto': return haRisposto(n)
        case 'in_attesa': return !!n.inviato_il && !haRisposto(n)
        default: return true
      }
    })
    .sort((a, b) => a.cognome_riferimento.localeCompare(b.cognome_riferimento, 'it', { sensitivity: 'base' }))
}

/**
 * Stato della risposta di un nucleo (decisione B1 del 08/12/2026).
 * Se il nucleo ha risposto dal sito vale l'ultima risposta: «sì» conta le persone che ha indicato,
 * «no» conta tutto il nucleo. Senza risposta dal sito valgono gli stati messi a mano sugli invitati.
 */
export function statoRisposta(
  persone: number,
  stati: { stato: RsvpStatus; persone: number }[],
  ultima: { partecipa: boolean; persone: number | null } | null,
): { risposta: RispostaNucleo; persone_confermate: number; persone_declinate: number } {
  if (ultima) {
    return ultima.partecipa
      ? { risposta: 'confermato', persone_confermate: ultima.persone ?? persone, persone_declinate: 0 }
      : { risposta: 'declinato', persone_confermate: 0, persone_declinate: persone }
  }
  let conf = 0, decl = 0, attesa = 0, pConf = 0, pDecl = 0
  for (const g of stati) {
    if (g.stato === 'confermato') { conf++; pConf += g.persone }
    else if (g.stato === 'declinato') { decl++; pDecl += g.persone }
    else attesa++
  }
  const risposta: RispostaNucleo = conf + decl === 0 ? 'in_attesa' : attesa > 0 ? 'parziale' : conf > 0 ? 'confermato' : 'declinato'
  return { risposta, persone_confermate: pConf, persone_declinate: pDecl }
}

export function riepilogo(nuclei: NucleoInvito[]) {
  const inviati = nuclei.filter((n) => n.inviato_il).length
  return {
    totale: nuclei.length,
    inviati,
    daInviare: nuclei.length - inviati,
    risposte: nuclei.filter(haRisposto).length,
    personeInvitate: nuclei.reduce((s, n) => s + n.n_persone, 0),
    personeConfermate: nuclei.reduce((s, n) => s + n.persone_confermate, 0),
    personeDeclinate: nuclei.reduce((s, n) => s + n.persone_declinate, 0),
    daSollecitare: nuclei.filter((n) => n.inviato_il && !haRisposto(n)).length,
  }
}

const fmtData = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDataInvio(iso: string): string {
  return fmtData.format(new Date(iso))
}
