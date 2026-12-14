'use client'
import { useState, useEffect, useMemo } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/button'
import type { Guest, Nucleo } from '@/types'

const inputClass = 'w-full h-11 px-3 rounded-xl border border-[#ece8e0] bg-[#F8F6F1] text-sm text-[#2a1f1a] focus:outline-none focus:ring-2 focus:ring-[#AD5138]/30 focus:border-[#AD5138] transition-all'
const labelClass = 'block text-xs font-medium text-[#7A4A3A] mb-1.5 uppercase tracking-wide'

interface NucleoFormProps {
  nucleo?: Nucleo
  guests: Guest[]
  nuclei: Nucleo[]
  open: boolean
  onClose: () => void
  onSaved: () => void
}

export function NucleoForm({ nucleo, guests, nuclei, open, onClose, onSaved }: NucleoFormProps) {
  const [form, setForm] = useState({
    cognome_riferimento: '',
    n_componenti: 1,
    n_bomboniere: 1,
    tipo_bomboniera: '',
    note: '',
    invitati_ids: [] as string[],
  })
  const [cerca, setCerca] = useState('')
  const nomeNucleo = useMemo(() => new Map(nuclei.map((n) => [n.id, n.cognome_riferimento])), [nuclei])
  // prima i membri scelti, poi chi non ha un nucleo, poi gli altri; la ricerca filtra per nome e cognome
  const candidati = useMemo(() => {
    const q = cerca.trim().toLowerCase()
    const peso = (g: Guest) => form.invitati_ids.includes(g.id) ? 0 : g.nucleo_ids.length === 0 ? 1 : 2
    return guests
      .filter((g) => !q || `${g.nome} ${g.cognome}`.toLowerCase().includes(q))
      .sort((a, b) => peso(a) - peso(b) || `${a.cognome} ${a.nome}`.localeCompare(`${b.cognome} ${b.nome}`, 'it'))
  }, [guests, cerca, form.invitati_ids])
  const personeMembri = guests.filter((g) => form.invitati_ids.includes(g.id)).reduce((s, g) => s + (g.n_persone ?? 1), 0)
  const toggle = (id: string) => setForm((f) => ({
    ...f,
    invitati_ids: f.invitati_ids.includes(id) ? f.invitati_ids.filter((x) => x !== id) : [...f.invitati_ids, id],
  }))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (nucleo) {
      setForm({
        cognome_riferimento: nucleo.cognome_riferimento,
        n_componenti: nucleo.n_componenti,
        n_bomboniere: nucleo.n_bomboniere,
        tipo_bomboniera: nucleo.tipo_bomboniera ?? '',
        note: nucleo.note ?? '',
        invitati_ids: nucleo.invitati_ids,
      })
    } else {
      setForm({ cognome_riferimento: '', n_componenti: 1, n_bomboniere: 1, tipo_bomboniera: '', note: '', invitati_ids: [] })
    }
    setCerca('')
  }, [nucleo, open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const method = nucleo ? 'PATCH' : 'POST'
    const body = nucleo ? { id: nucleo.id, ...form } : form
    try {
      const res = await fetch('/api/nuclei', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string }
        throw new Error(data.error ?? `HTTP ${res.status}`)
      }
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore nel salvataggio.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={nucleo ? 'Modifica nucleo' : 'Nuovo nucleo'}>
        <form onSubmit={handleSubmit} className="space-y-4 px-1">
          <div>
            <label htmlFor="bomboniere-field-1" className={labelClass}>Cognome di riferimento</label>
            <input id="bomboniere-field-1"
              value={form.cognome_riferimento}
              required
              onChange={(e) => setForm((f) => ({ ...f, cognome_riferimento: e.target.value }))}
              className={inputClass}
              placeholder="es. Rossi"
            />
          </div>
          <fieldset>
            <legend className={labelClass}>Chi fa parte del nucleo</legend>
            <input
              aria-label="Cerca un invitato"
              value={cerca}
              onChange={(e) => setCerca(e.target.value)}
              placeholder="Cerca per nome…"
              className={inputClass}
            />
            <ul className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-[#ece8e0] divide-y divide-[#f1ece4] bg-white">
              {candidati.map((g) => {
                const altro = g.nucleo_ids.find((id) => id !== nucleo?.id)
                return (
                  <li key={g.id}>
                    <label className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.invitati_ids.includes(g.id)}
                        onChange={() => toggle(g.id)}
                        className="w-4 h-4 accent-[#AD5138]"
                      />
                      <span className="flex-1 min-w-0 truncate text-[#2a1f1a]">{g.nome} {g.cognome}</span>
                      <span className="text-xs text-[#78695F] tabular-nums">{g.n_persone ?? 1} pers.</span>
                      {altro && !form.invitati_ids.includes(g.id) && (
                        <span className="text-xs text-[#806330] truncate max-w-[110px]">ora in {nomeNucleo.get(altro) ?? 'altro nucleo'}</span>
                      )}
                    </label>
                  </li>
                )
              })}
              {candidati.length === 0 && <li className="px-3 py-3 text-sm text-[#78695F]">Nessun invitato trovato</li>}
            </ul>
            <p className="text-xs text-[#78695F] mt-1.5">
              {form.invitati_ids.length > 0
                ? `${form.invitati_ids.length} ${form.invitati_ids.length === 1 ? 'invitato' : 'invitati'} · ${personeMembri} ${personeMembri === 1 ? 'persona' : 'persone'} (calcolate dagli invitati)`
                : 'Nessun invitato scelto: vale il numero di componenti qui sotto.'}
              {' '}Chi era in un altro nucleo viene spostato qui.
            </p>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            {form.invitati_ids.length === 0 && (
            <div>
              <label htmlFor="bomboniere-field-2" className={labelClass}>N° componenti</label>
              <input id="bomboniere-field-2"
                type="number"
                min={1}
                value={form.n_componenti}
                onChange={(e) => setForm((f) => ({ ...f, n_componenti: parseInt(e.target.value) || 1 }))}
                className={inputClass}
              />
            </div>
            )}
            <div>
              <label htmlFor="bomboniere-field-3" className={labelClass}>N° bomboniere</label>
              <input id="bomboniere-field-3"
                type="number"
                min={0}
                value={form.n_bomboniere}
                onChange={(e) => setForm((f) => ({ ...f, n_bomboniere: parseInt(e.target.value) || 0 }))}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="bomboniere-field-4" className={labelClass}>Tipo bomboniera</label>
            <input id="bomboniere-field-4"
              value={form.tipo_bomboniera}
              onChange={(e) => setForm((f) => ({ ...f, tipo_bomboniera: e.target.value }))}
              placeholder="es. Tag citazione con chiave"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="bomboniere-field-5" className={labelClass}>Note</label>
            <input id="bomboniere-field-5"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div className="pt-2 pb-6">
            <Button
              type="submit"
              disabled={saving}
              className="w-full h-12 bg-[#AD5138] hover:bg-[#903F2B] text-white font-semibold rounded-2xl text-sm "
            >
              {saving ? 'Salvataggio...' : nucleo ? 'Salva modifiche' : 'Aggiungi nucleo'}
            </Button>
            {error && <p role="alert" className="text-sm text-[#994C42] mt-2">{error}</p>}
          </div>
        </form>
    </Modal>
  )
}
