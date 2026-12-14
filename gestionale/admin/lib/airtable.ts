import 'server-only'
import type { AirtableRecord } from '@/types'

// AIRTABLE_API_URL lets the showcase run against a local mock (see ../mock-airtable)
const BASE_URL = process.env.AIRTABLE_API_URL ?? 'https://api.airtable.com/v0'

function getConfig() {
  const token = process.env.AIRTABLE_TOKEN
  const baseId = process.env.AIRTABLE_BASE_ID
  if (!token || !baseId) {
    throw new Error('Missing AIRTABLE_TOKEN or AIRTABLE_BASE_ID env vars')
  }
  return { token, baseId }
}

async function airtableFetch(path: string, options: RequestInit = {}) {
  const { token, baseId } = getConfig()
  const res = await fetch(`${BASE_URL}/${baseId}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
    cache: 'no-store',
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Airtable ${res.status}: ${errText}`)
  }
  return res.json()
}

interface ListParams {
  fields?: string[]
  filterByFormula?: string
  sort?: { field: string; direction?: 'asc' | 'desc' }[]
  maxRecords?: number
}

export async function listRecords<T = Record<string, unknown>>(
  tableId: string,
  params: ListParams = {},
): Promise<AirtableRecord<T>[]> {
  const records: AirtableRecord<T>[] = []
  let offset: string | undefined

  do {
    const qs = new URLSearchParams()
    qs.set('returnFieldsByFieldId', 'true')
    params.fields?.forEach((f) => qs.append('fields[]', f))
    if (params.filterByFormula) qs.set('filterByFormula', params.filterByFormula)
    params.sort?.forEach((s, i) => {
      qs.set(`sort[${i}][field]`, s.field)
      if (s.direction) qs.set(`sort[${i}][direction]`, s.direction)
    })
    if (params.maxRecords) qs.set('maxRecords', String(params.maxRecords))
    if (offset) qs.set('offset', offset)

    const data = await airtableFetch(`/${tableId}?${qs.toString()}`)
    records.push(...data.records)
    offset = data.offset
  } while (offset)

  return records
}

export async function createRecord<T = Record<string, unknown>>(
  tableId: string,
  fields: Record<string, unknown>,
): Promise<AirtableRecord<T>> {
  return airtableFetch(`/${tableId}?returnFieldsByFieldId=true`, {
    method: 'POST',
    body: JSON.stringify({ fields }),
  })
}

/** Fino a 10 righe in una sola chiamata (limite di Airtable): evita il 429 a 5 richieste al secondo. */
export async function createRecords<T = Record<string, unknown>>(
  tableId: string,
  rows: Record<string, unknown>[],
): Promise<AirtableRecord<T>[]> {
  const data = await airtableFetch(`/${tableId}?returnFieldsByFieldId=true`, {
    method: 'POST',
    body: JSON.stringify({ records: rows.map((fields) => ({ fields })) }),
  })
  return data.records
}

export async function updateRecord<T = Record<string, unknown>>(
  tableId: string,
  recordId: string,
  fields: Record<string, unknown>,
): Promise<AirtableRecord<T>> {
  return airtableFetch(`/${tableId}/${recordId}?returnFieldsByFieldId=true`, {
    method: 'PATCH',
    body: JSON.stringify({ fields }),
  })
}

export async function getRecord<T = Record<string, unknown>>(tableId: string, recordId: string): Promise<AirtableRecord<T>> {
  return airtableFetch(`/${tableId}/${recordId}?returnFieldsByFieldId=true`)
}

export async function deleteRecord(tableId: string, recordId: string): Promise<void> {
  await airtableFetch(`/${tableId}/${recordId}`, { method: 'DELETE' })
}
