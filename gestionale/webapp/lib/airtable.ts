import 'server-only'
import Airtable from 'airtable'

const apiKey = process.env.AIRTABLE_API_KEY
const baseId = process.env.AIRTABLE_BASE_ID
if (!apiKey || !baseId) {
  throw new Error('Missing AIRTABLE_API_KEY or AIRTABLE_BASE_ID env vars')
}
const base = new Airtable({ apiKey }).base(baseId)

export const rsvpTable = base('tblDemo0000000001') // Table: RSVP
export const configTable = base('tblDemo0000000002') // Table: App Config

// Reads a value from App Config table by key
export async function getConfig(key: string): Promise<string | null> {
  try {
    const escaped = key.replace(/"/g, '\\"')
    const records = await configTable
      .select({ filterByFormula: `{Key} = "${escaped}"`, maxRecords: 1 })
      .firstPage()
    if (!records.length) return null
    return (records[0].fields['Value'] as string) ?? null
  } catch (err) {
    console.error('[airtable] getConfig failed for key:', key, err)
    return null
  }
}
