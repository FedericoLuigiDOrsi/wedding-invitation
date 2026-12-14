import { SectionWrapper } from '@/components/ui/SectionWrapper'

export function InviteTextSection() {
  return (
    <SectionWrapper id="invito" className="text-center">
      <p className="font-serif italic text-moka/90 text-sm tracking-widest mb-4">— con immensa gioia —</p>
      <h1 className="font-[family-name:var(--font-script)] text-salmon text-5xl mb-2 leading-tight">
        Sposo
      </h1>
      <p className="font-serif italic text-moka/90 text-xl mb-2">&</p>
      <h2 className="font-[family-name:var(--font-script)] text-salmon text-5xl mb-6 leading-tight">
        Sposa
      </h2>
      <p className="font-serif italic text-moka/90 text-lg leading-relaxed">
        annunciano con gioia il loro matrimonio<br />
        e vi invitano a condividere<br />
        questo giorno speciale con loro
      </p>
      <div className="mt-6 inline-block px-6 py-3 rounded-full border border-[#D4B896] bg-white/60">
        <p className="font-serif text-moka/95 text-sm tracking-wider">
          Sabato · 22 Maggio 2027
        </p>
      </div>
    </SectionWrapper>
  )
}
