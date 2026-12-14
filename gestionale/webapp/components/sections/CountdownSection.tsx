'use client'
import { useEffect, useState } from 'react'
import { SectionWrapper } from '@/components/ui/SectionWrapper'
import { BotanicDivider } from '@/components/ui/BotanicDivider'
import { getCountdown } from '@/lib/utils'
import type { CountdownValues } from '@/types'
import { weddingConfig } from '@/config/wedding.config'

export function CountdownSection() {
  // null on the very first render (server + pre-hydration client) so the two match exactly;
  // the real value lands a moment later via the effect below, once we're safely client-only.
  const [countdown, setCountdown] = useState<CountdownValues | null>(null)

  useEffect(() => {
    const tick = () => setCountdown(getCountdown(weddingConfig.dataMatrimonio))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <SectionWrapper id="countdown" className="text-center">
      <BotanicDivider />
      <p className="font-serif italic text-moka/90 text-sm tracking-widest mb-6 mt-4">Al fatidico sì</p>
      <div className="flex justify-center gap-4">
        {[
          { value: countdown?.days, label: 'giorni' },
          { value: countdown?.hours, label: 'ore' },
          { value: countdown?.minutes, label: 'min' },
          { value: countdown?.seconds, label: 'sec' },
        ].map(({ value, label }) => (
          <div key={label} className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-white border border-[#ece8e0] flex items-center justify-center shadow-sm">
              <span className="font-serif text-3xl font-semibold text-salmon">
                {value != null ? String(value).padStart(2, '0') : '--'}
              </span>
            </div>
            <span className="text-xs text-moka/90 mt-1 uppercase tracking-widest">{label}</span>
          </div>
        ))}
      </div>
      <BotanicDivider />
    </SectionWrapper>
  )
}
