// webapp/lib/airtable-nuclei.ts
import 'server-only'

const BASE_URL = 'https://api.airtable.com/v0'
const BASE_ID = process.env.AIRTABLE_BASE_ID
const API_KEY = process.env.AIRTABLE_API_KEY

const TABLES = {
  NUCLEI: 'tblDemo0000000004',
  INVITATI: 'tblDemo0000000003',
  RSVP: 'tblDemo0000000001',
}

const FIELDS = {
  NUCLEI_TOKEN: 'fldDemo0000000905',
  NUCLEI_COGNOME: 'fldDemo0000000035',
  NUCLEI_INVITATI: 'fldDemo0000000040',
  INVITATI_NOME: 'fldDemo0000000027',
  INVITATI_COGNOME: 'fldDemo0000000028',
  INVITATI_RSVP_STATUS: 'fldDemo0000000030',
  INVITATI_ALLERGIE: 'fldDemo0000000032',
  INVITATI_RSVP_LINK: 'fldDemo0000000903',
  INVITATI_NUCLEO: 'fldDemo0000000034',
  RSVP_NOME: 'fldDemo0000000011',
  RSVP_COGNOME: 'fldDemo0000000012',
  RSVP_PARTECIPA: 'fldDemo0000000013',
  RSVP_N_PERSONE: 'fldDemo0000000014',
  RSVP_ALLERGIE: 'fldDemo0000000015',
  RSVP_MESSAGGIO: 'fldDemo0000000016',
  RSVP_DATA_RISPOSTA: 'fldDemo0000000017',
  RSVP_INVITATI: 'fldDemo0000000018',
} as const

function assertEnv() {
  if (!BASE_ID || !API_KEY) throw new Error('Missing AIRTABLE_BASE_ID or AIRTABLE_API_KEY env vars')
}

async function airtableFetch(path: string, options: RequestInit = {}) {
  assertEnv()
  const res = await fetch(`${BASE_URL}/${BASE_ID}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json', ...options.headers },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Airtable ${res.status}: ${await res.text()}`)
  return res.json()
}

export type RsvpStatus = 'in_attesa' | 'confermato' | 'declinato'

export interface NucleoInvitato {
  id: string
  nome: string
  cognome: string
  rsvpStatus: RsvpStatus
  allergie: string
}

export interface NucleoConInvitati {
  id: string
  cognomeRiferimento: string
  invitati: NucleoInvitato[]
}

export interface RispostaInvitato {
  invitatoId: string
  partecipa: boolean
  allergie: string
}

export async function getNucleoByToken(token: string): Promise<NucleoConInvitati | null> {
  const escaped = token.replace(/"/g, '\\"')
  const qs = new URLSearchParams({
    returnFieldsByFieldId: 'true',
    filterByFormula: `{${FIELDS.NUCLEI_TOKEN}} = "${escaped}"`,
    maxRecords: '1',
  })
  const data = await airtableFetch(`/${TABLES.NUCLEI}?${qs}`)
  const nucleo = data.records[0]
  if (!nucleo) return null

  const invitatiIds: string[] = nucleo.fields[FIELDS.NUCLEI_INVITATI] ?? []
  if (invitatiIds.length === 0) {
    return { id: nucleo.id, cognomeRiferimento: nucleo.fields[FIELDS.NUCLEI_COGNOME] ?? '', invitati: [] }
  }

  const formula = `OR(${invitatiIds.map(id => `RECORD_ID()="${id}"`).join(',')})`
  const invQs = new URLSearchParams({ returnFieldsByFieldId: 'true', filterByFormula: formula })
  const invData = await airtableFetch(`/${TABLES.INVITATI}?${invQs}`)

  return {
    id: nucleo.id,
    cognomeRiferimento: nucleo.fields[FIELDS.NUCLEI_COGNOME] ?? '',
    invitati: invData.records.map((r: { id: string; fields: Record<string, unknown> }) => ({
      id: r.id,
      nome: (r.fields[FIELDS.INVITATI_NOME] as string) ?? '',
      cognome: (r.fields[FIELDS.INVITATI_COGNOME] as string) ?? '',
      rsvpStatus: (r.fields[FIELDS.INVITATI_RSVP_STATUS] as RsvpStatus) ?? 'in_attesa',
      allergie: (r.fields[FIELDS.INVITATI_ALLERGIE] as string) ?? '',
    })),
  }
}

export async function submitConferma(
  nucleoId: string,
  cognomeRiferimento: string,
  risposte: RispostaInvitato[],
  messaggio: string
): Promise<void> {
  void nucleoId
  const nPersone = risposte.filter(r => r.partecipa).length

  const rsvpRecord = await airtableFetch(`/${TABLES.RSVP}?returnFieldsByFieldId=true`, {
    method: 'POST',
    body: JSON.stringify({
      fields: {
        [FIELDS.RSVP_NOME]: cognomeRiferimento,
        [FIELDS.RSVP_COGNOME]: '',
        [FIELDS.RSVP_PARTECIPA]: nPersone > 0,
        [FIELDS.RSVP_N_PERSONE]: nPersone,
        [FIELDS.RSVP_ALLERGIE]: risposte.filter(r => r.allergie).map(r => r.allergie).join('; '),
        [FIELDS.RSVP_MESSAGGIO]: messaggio,
        [FIELDS.RSVP_DATA_RISPOSTA]: new Date().toISOString(),
        [FIELDS.RSVP_INVITATI]: risposte.map(r => r.invitatoId),
      },
    }),
  })

  await Promise.all(
    risposte.map(r =>
      airtableFetch(`/${TABLES.INVITATI}/${r.invitatoId}?returnFieldsByFieldId=true`, {
        method: 'PATCH',
        body: JSON.stringify({
          fields: {
            [FIELDS.INVITATI_RSVP_STATUS]: r.partecipa ? 'confermato' : 'declinato',
            [FIELDS.INVITATI_ALLERGIE]: r.allergie,
            [FIELDS.INVITATI_RSVP_LINK]: [rsvpRecord.id],
          },
        }),
      })
    )
  )
}
