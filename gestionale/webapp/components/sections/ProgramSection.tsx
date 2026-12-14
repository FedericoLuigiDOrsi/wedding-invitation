import type { ComponentType } from 'react'
import { SectionWrapper } from '@/components/ui/SectionWrapper'
import { BotanicDivider } from '@/components/ui/BotanicDivider'
import {
  IconChurch,
  IconWine,
  IconUtensils,
  IconMusic,
} from '@/components/ui/icons'

interface ProgramEvent {
  time: string
  label: string
  note: string | null
  Icon: ComponentType<{ size?: number; className?: string }>
}

const events: ProgramEvent[] = [
  {
    time: '11:00',
    label: 'Arrivo in chiesa',
    note: 'Valleverde',
    Icon: IconChurch,
  },
  {
    time: '11:30',
    label: 'Cerimonia religiosa',
    note: null,
    Icon: IconChurch,
  },
  {
    time: '13:30',
    label: 'Arrivo al ricevimento',
    note: 'Villa Le Ginestre, Valleverde',
    Icon: IconWine,
  },
  {
    time: '14:00',
    label: 'Pranzo',
    note: null,
    Icon: IconUtensils,
  },
  {
    time: '21:00',
    label: 'Arrivederci',
    note: 'Fine prevista',
    Icon: IconMusic,
  },
]

export function ProgramSection() {
  return (
    <SectionWrapper id="programma">
      <BotanicDivider />
      <h2 className="font-[family-name:var(--font-script)] text-center text-salmon text-4xl mb-8 mt-2">
        Il programma
      </h2>
      <div className="relative max-w-[480px] mx-auto">
        {/* Vertical line */}
        <div className="absolute left-5 top-0 bottom-0 w-px bg-[#D4B896]" />
        <div className="space-y-6">
          {events.map((e, i) => (
            <div key={i} className="flex gap-4 items-start">
              {/* Icon circle */}
              <div className="w-10 h-10 rounded-full bg-white border border-[#D4B896] flex items-center justify-center flex-shrink-0 z-10 text-salmon">
                <e.Icon size={16} />
              </div>
              {/* Text */}
              <div className="pt-1.5">
                <p className="font-sans text-moka/90 text-xs tracking-widest uppercase mb-0.5">
                  {e.time}
                </p>
                <p className="font-serif italic text-moka text-lg leading-tight">{e.label}</p>
                {e.note && (
                  <p className="font-sans text-xs text-moka/90 mt-0.5">{e.note}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
      <BotanicDivider />
    </SectionWrapper>
  )
}
