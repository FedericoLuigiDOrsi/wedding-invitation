'use client'
import { daysToWedding } from '@/lib/utils'
import { weddingConfig } from '@/config/wedding.config'
import { format } from 'date-fns'
import { it } from 'date-fns/locale'

export function CountdownWidget() {
  const days = daysToWedding()
  return <section className="countdown">
    <p className="eyebrow">Arturo & Kira</p>
    <p className="font-serif text-2xl mt-4">Il sì si avvicina.</p>
    <p className="countdown-number mt-5">{Math.max(0, days)}</p>
    <p className="text-sm text-[#66594f] mt-1">{days < 0 ? 'Il vostro giorno da ricordare' : days === 0 ? 'Oggi è il vostro giorno' : 'giorni al nostro giorno'}</p>
    <div className="border-t border-[#d8cfc1] mt-7 pt-5"><p className="text-sm font-medium">{format(new Date(weddingConfig.dataMatrimonio), 'd MMMM yyyy', { locale: it })}</p><p className="text-xs text-[#66594f] mt-1">Villa Le Ginestre · Valleverde</p></div>
  </section>
}
