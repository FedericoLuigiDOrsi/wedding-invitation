'use client'
import { CopyIcon, ArrowUpRightIcon } from '@phosphor-icons/react'
import { formatDataInvio } from '@/lib/inviti'
import type { NucleoInvito } from '@/types'

interface Props {
  nucleo: NucleoInvito
  busy: boolean
  onSend: (n: NucleoInvito) => void
  onCopy: (n: NucleoInvito) => void
}

const responseLabels = {
  confermato: 'Confermato', declinato: 'Declinato', parziale: 'Risposta parziale', in_attesa: 'Nessuna risposta',
}

export function NucleoInvitoCard({ nucleo: n, busy, onSend, onCopy }: Props) {
  const sent = !!n.inviato_il
  return <article className="invite-row" aria-label={`Invito ${n.cognome_riferimento}`} aria-busy={busy}>
    <div className="invite-person">
      <span className="invite-initial" aria-hidden="true">{n.cognome_riferimento.slice(0, 1).toLocaleUpperCase('it')}</span>
      <div className="min-w-0"><h2 className="font-medium text-[15px] break-words">{n.cognome_riferimento}</h2><p className="text-sm text-[#78695F] mt-1">{n.n_persone} {n.n_persone === 1 ? 'persona' : 'persone'}</p></div>
    </div>
    <div className="invite-delivery"><span className={`status-label ${sent ? 'status-positive' : 'status-neutral'}`}>{sent ? 'Inviato' : 'Da inviare'}</span><p className="text-xs text-[#78695F] mt-2">{sent ? `${formatDataInvio(n.inviato_il!)}${n.inviato_da ? ` · ${n.inviato_da}` : ''}` : 'Link personale pronto'}</p></div>
    <div className="invite-response"><span className={`status-label ${n.risposta === 'confermato' ? 'status-positive' : n.risposta === 'declinato' ? 'status-negative' : n.risposta === 'parziale' ? 'status-warning' : 'status-neutral'}`}>{responseLabels[n.risposta]}</span>{n.risposta !== 'in_attesa' && <p className="text-xs text-[#78695F] mt-2">{n.persone_confermate} sì · {n.persone_declinate} no{n.risposta_il ? ` · ${formatDataInvio(n.risposta_il)}` : ''}</p>}</div>
    <div className="invite-actions"><button type="button" className="button-secondary" disabled={busy} onClick={() => onSend(n)} aria-label={`${sent ? 'Gestisci' : 'Prepara'} invito ${n.cognome_riferimento}`}>{sent ? 'Gestisci' : 'Prepara invito'}<ArrowUpRightIcon aria-hidden="true" size={16} /></button><button type="button" className="icon-button" aria-label={`Copia link di ${n.cognome_riferimento}`} title="Copia il link personale" onClick={() => onCopy(n)}><CopyIcon aria-hidden="true" size={18} /></button></div>
  </article>
}
