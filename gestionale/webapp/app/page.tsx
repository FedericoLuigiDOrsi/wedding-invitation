import { LandingLetter } from '@/components/sections/LandingLetter'
import { CountdownSection } from '@/components/sections/CountdownSection'
import { InviteTextSection } from '@/components/sections/InviteTextSection'
import { ProgramSection } from '@/components/sections/ProgramSection'
import { LocationSection } from '@/components/sections/LocationSection'
import { RsvpSection } from '@/components/sections/RsvpSection'
import { AlbumSection } from '@/components/sections/AlbumSection'
import { weddingConfig } from '@/config/wedding.config'

export default function HomePage() {
  return (
    <main className="bg-linen min-h-screen">
      <LandingLetter />
      {weddingConfig.sezioni.countdown && <CountdownSection />}
      <InviteTextSection />
      {weddingConfig.sezioni.programma && <ProgramSection />}
      {weddingConfig.sezioni.location && <LocationSection />}
      {weddingConfig.sezioni.rsvp && <RsvpSection />}
      {weddingConfig.sezioni.album && <AlbumSection />}
      <footer className="text-center py-10 text-xs text-[#76654E]">
        {weddingConfig.iniziali} · {weddingConfig.testi.footerAnno} · con amore
      </footer>
    </main>
  )
}
