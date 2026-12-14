import { notFound } from 'next/navigation'
import { getNucleoByToken } from '@/lib/airtable-nuclei'
import { InvitoConferma } from '@/components/sections/InvitoConferma'

export default async function InvitoPage({ params }: { params: { token: string } }) {
  const nucleo = await getNucleoByToken(params.token)
  if (!nucleo || nucleo.invitati.length === 0) notFound()

  return (
    <main className="bg-linen min-h-screen">
      <InvitoConferma
        token={params.token}
        cognomeRiferimento={nucleo.cognomeRiferimento}
        invitatiIniziali={nucleo.invitati}
      />
    </main>
  )
}
