import type { Guest, Nucleo } from '@/types'

// Logica pura della lavagna dei nuclei: niente React, niente fetch (la prova `npm test` la carica così com'è).

const perNome = (a: Guest, b: Guest) =>
  a.cognome.localeCompare(b.cognome, 'it') || a.nome.localeCompare(b.nome, 'it')
// ponytail: copia di `persone` in tavoli.ts, node --test non risolve un import senza estensione
const persone = (g: Guest) => Math.max(1, g.n_persone || 1)

/** Un nucleo per persona: se Airtable ne ha più di uno vale il primo. */
export function nucleoDi(g: Guest): string | null {
  return g.nucleo_ids?.[0] ?? null
}

export function membri(nucleoId: string, ospiti: Guest[]): Guest[] {
  return ospiti.filter(g => nucleoDi(g) === nucleoId).sort(perNome)
}

/** Anche chi punta a un nucleo che non c'è più (cancellato in Airtable): così non sparisce. */
export function senzaNucleo(ospiti: Guest[], nuclei: Nucleo[]): Guest[] {
  const esistono = new Set(nuclei.map(n => n.id))
  return ospiti.filter(g => { const n = nucleoDi(g); return !n || !esistono.has(n) }).sort(perNome)
}

/** Declinati compresi: la bomboniera va alla famiglia. */
export function personeNucleo(nucleoId: string, ospiti: Guest[]): number {
  return ospiti.reduce((s, g) => (nucleoDi(g) === nucleoId ? s + persone(g) : s), 0)
}

/** L'API risponde 409 sui nuclei invitati: lì il pulsante non c'è. */
export function eliminabile(n: Nucleo, ospiti: Guest[]): boolean {
  return !n.invitato && !ospiti.some(g => nucleoDi(g) === n.id)
}

export function nomeNuovoNucleo(g: Guest): string {
  return `${g.cognome} ${g.nome}`.trim()
}

export function testoSpostamentoNucleo(o: Guest, da: Nucleo | null, a: Nucleo | null): { testo: string; avviso: boolean } {
  const parti = [`${o.nome} ${o.cognome} → ${a ? a.cognome_riferimento : 'senza nucleo'}`]
  if (da?.invitato) parti.push(`Il link di ${da.cognome_riferimento} non includerà più ${o.nome}`)
  if (a?.invitato) parti.push(`Il link di ${a.cognome_riferimento} ora include anche ${o.nome}`)
  return { testo: parti.join('. '), avviso: parti.length > 1 }
}
