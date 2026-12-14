import { SectionWrapper } from '@/components/ui/SectionWrapper'
import { BotanicDivider } from '@/components/ui/BotanicDivider'
import { IconMapPin, IconHome } from '@/components/ui/icons'
import { weddingConfig } from '@/config/wedding.config'

const locations = [
  {
    number: '01',
    label: 'Cerimonia',
    name: weddingConfig.cerimonia.nome,
    address: weddingConfig.cerimonia.indirizzo,
    time: `ore ${weddingConfig.cerimonia.ora}`,
    mapsUrl: weddingConfig.cerimonia.mapsUrl,
    Icon: IconMapPin,
    thumbFrom: '#F5F0E8',
    thumbTo: '#EDE8DE',
  },
  {
    number: '02',
    label: 'Ricevimento',
    name: weddingConfig.ricevimento.nome,
    address: weddingConfig.ricevimento.indirizzo,
    time: `Arrivo ore ${weddingConfig.ricevimento.ora}`,
    mapsUrl: weddingConfig.ricevimento.mapsUrl,
    Icon: IconHome,
    thumbFrom: '#FFF5F0',
    thumbTo: '#F5EDE0',
  },
]

export function LocationSection() {
  return (
    <SectionWrapper id="location">
      <h2 className="font-[family-name:var(--font-script)] text-center text-salmon text-4xl mb-2">
        Dove ci troviamo
      </h2>
      <p className="font-sans text-center text-moka/90 text-xs tracking-widest uppercase mb-8">
        {weddingConfig.cerimonia.indirizzo.split(',')[1]?.trim() ?? ''} · {weddingConfig.ricevimento.indirizzo.split(',')[0]?.trim() ?? ''}
      </p>

      <div className="max-w-[480px] mx-auto space-y-6">
        {locations.map((loc, i) => (
          <div key={loc.number}>
            {/* Location row */}
            <div className="flex gap-4 items-start">
              {/* Thumbnail */}
              <div
                className="w-16 h-16 rounded flex-shrink-0 flex items-center justify-center text-[#7A6040]"
                style={{
                  background: `linear-gradient(135deg, ${loc.thumbFrom}, ${loc.thumbTo})`,
                }}
              >
                <loc.Icon size={24} />
              </div>

              {/* Content */}
              <div className="flex-1">
                <p className="font-sans text-moka/90 text-[10px] tracking-[3px] uppercase mb-1">
                  {loc.number} · {loc.label}
                </p>
                <p className="font-serif italic text-salmon text-xl leading-tight mb-1">
                  {loc.name}
                </p>
                <p className="font-sans text-moka/90 text-xs leading-relaxed">
                  {loc.address} · {loc.time}
                </p>
                <a
                  href={loc.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-2 font-sans text-[10px] tracking-[2px] uppercase text-salmon border border-salmon px-3 py-1 rounded-sm hover:bg-salmon hover:text-white transition-colors"
                >
                  Apri in Maps →
                </a>
              </div>
            </div>

            {/* Divider between items */}
            {i < locations.length - 1 && (
              <div className="mt-6 w-full h-px bg-[#E8DFD0]" />
            )}
          </div>
        ))}
      </div>

      <BotanicDivider />
    </SectionWrapper>
  )
}
