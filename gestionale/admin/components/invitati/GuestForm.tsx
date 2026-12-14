'use client'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Guest, RsvpStatus, GruppoGuest, Nucleo, Tavolo } from '@/types'

interface GuestFormProps {
  guest?: Guest
  open: boolean
  onClose: () => void
  onSaved: () => void
  nuclei?: Nucleo[]
  tavoli?: Tavolo[]
}

const inputClass = 'w-full h-11 px-3 rounded-xl border border-[#ece8e0] bg-[#F8F6F1] text-sm text-[#2a1f1a] focus:outline-none focus:ring-2 focus:ring-[#AD5138]/30 focus:border-[#AD5138] transition-all'
const labelClass = 'block text-xs font-medium text-[#7A4A3A] mb-1.5 uppercase tracking-wide'

export function GuestForm({ guest, open, onClose, onSaved, nuclei = [], tavoli = [] }: GuestFormProps) {
  const [form, setForm] = useState({
    nome: '',
    cognome: '',
    gruppo: 'amici' as GruppoGuest,
    rsvp_status: 'in_attesa' as RsvpStatus,
    n_persone: 1,
    allergie: '',
    note: '',
    nucleo_id: '',
    tavolo_id: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (guest) {
      setForm({
        nome: guest.nome,
        cognome: guest.cognome,
        gruppo: guest.gruppo,
        rsvp_status: guest.rsvp_status,
        n_persone: guest.n_persone,
        allergie: guest.allergie ?? '',
        note: guest.note ?? '',
        nucleo_id: guest.nucleo_ids?.[0] ?? '',
        tavolo_id: guest.tavolo_ids?.[0] ?? '',
      })
    } else {
      setForm({ nome: '', cognome: '', gruppo: 'amici', rsvp_status: 'in_attesa', n_persone: 1, allergie: '', note: '', nucleo_id: '', tavolo_id: '' })
    }
    setError(null)
  }, [guest, open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const method = guest ? 'PATCH' : 'POST'
    const guestData = {
      nome: form.nome,
      cognome: form.cognome,
      gruppo: form.gruppo,
      rsvp_status: form.rsvp_status,
      n_persone: form.n_persone,
      allergie: form.allergie,
      note: form.note,
      nucleo_ids: form.nucleo_id && form.nucleo_id !== '__none__' ? [form.nucleo_id] : [],
      tavolo_ids: form.tavolo_id && form.tavolo_id !== '__none__' ? [form.tavolo_id] : [],
    }
    const body = guest ? { id: guest.id, ...guestData } : guestData
    try {
      const res = await fetch('/api/guests', {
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
    <Modal
      open={open}
      onClose={onClose}
      title={guest ? 'Modifica ospite' : 'Nuovo ospite'}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="invitati-field-1" className={labelClass}>Nome</label>
            <input id="invitati-field-1"
              value={form.nome}
              required
              autoFocus
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="invitati-field-2" className={labelClass}>Cognome</label>
            <input id="invitati-field-2"
              value={form.cognome}
              required
              onChange={(e) => setForm((f) => ({ ...f, cognome: e.target.value }))}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="invitati-field-6" className={labelClass}>Gruppo</label>
            <Select
              value={form.gruppo}
              onValueChange={(v) => setForm((f) => ({ ...f, gruppo: (v ?? 'altro') as GruppoGuest }))}
            >
              <SelectTrigger id="invitati-field-6" className={inputClass}>
                <SelectValue>{({ "famiglia Cognome": "Famiglia Cognome", 'famiglia Cognome': 'Famiglia Cognome', amici: 'Amici', lavoro: 'Lavoro', altro: 'Altro' })[form.gruppo]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="famiglia Cognome">Famiglia Cognome</SelectItem>
                <SelectItem value="famiglia Cognome">Famiglia Cognome</SelectItem>
                <SelectItem value="amici">Amici</SelectItem>
                <SelectItem value="lavoro">Lavoro</SelectItem>
                <SelectItem value="altro">Altro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="invitati-field-7" className={labelClass}>RSVP</label>
            <Select
              value={form.rsvp_status}
              onValueChange={(v) => setForm((f) => ({ ...f, rsvp_status: (v ?? 'in_attesa') as RsvpStatus }))}
            >
              <SelectTrigger id="invitati-field-7" className={inputClass}>
                <SelectValue>{({ in_attesa: 'In attesa', confermato: 'Confermato', declinato: 'Declinato' })[form.rsvp_status]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in_attesa">In attesa</SelectItem>
                <SelectItem value="confermato">Confermato</SelectItem>
                <SelectItem value="declinato">Declinato</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <label htmlFor="invitati-field-3" className={labelClass}>N° persone</label>
          <input id="invitati-field-3"
            type="number"
            min={1}
            value={form.n_persone}
            onChange={(e) => setForm((f) => ({ ...f, n_persone: parseInt(e.target.value) || 1 }))}
            className={inputClass}
          />
        </div>

        {nuclei.length > 0 && (
          <div>
            <label htmlFor="invitati-field-8" className={labelClass}>Nucleo familiare</label>
            <Select
              value={form.nucleo_id}
              onValueChange={(v: string | null) => setForm((f) => ({ ...f, nucleo_id: !v || v === '__none__' ? '' : v }))}
            >
              <SelectTrigger id="invitati-field-8" className={inputClass}>
                <SelectValue placeholder="Seleziona nucleo..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">— Nessuno —</SelectItem>
                {nuclei.map((n) => (
                  <SelectItem key={n.id} value={n.id}>
                    {n.cognome_riferimento}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {tavoli.length > 0 && (
          <div>
            <label htmlFor="invitati-field-9" className={labelClass}>Tavolo</label>
            <Select
              value={form.tavolo_id}
              onValueChange={(v: string | null) => setForm((f) => ({ ...f, tavolo_id: !v || v === '__none__' ? '' : v }))}
            >
              <SelectTrigger id="invitati-field-9" className={inputClass}>
                <SelectValue placeholder="Seleziona tavolo..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">— Nessuno —</SelectItem>
                {tavoli.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div>
          <label htmlFor="invitati-field-4" className={labelClass}>Allergie / intolleranze</label>
          <input id="invitati-field-4"
            value={form.allergie}
            onChange={(e) => setForm((f) => ({ ...f, allergie: e.target.value }))}
            placeholder="es. glutine, lattosio..."
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="invitati-field-5" className={labelClass}>Note</label>
          <input id="invitati-field-5"
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            className={inputClass}
          />
        </div>

        <div className="pt-2 pb-1">
          <Button
            type="submit"
            disabled={saving}
            className="w-full h-12 bg-[#AD5138] hover:bg-[#903F2B] text-white font-semibold rounded-2xl text-sm transition-all  "
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Salvataggio...
              </span>
            ) : (
              guest ? 'Salva modifiche' : 'Aggiungi ospite'
            )}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-[#994C42] mt-2 text-center animate-wiggle">{error}</p>
          )}
        </div>
      </form>
    </Modal>
  )
}
