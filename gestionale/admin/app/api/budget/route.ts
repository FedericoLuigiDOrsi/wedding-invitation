import { NextResponse } from 'next/server'
import { listRecords, updateRecord } from '@/lib/airtable'
import { TABLES, FIELDS } from '@/lib/airtable-schema'
import type { BudgetCategoria, BudgetStats, AirtableRecord, StatoPagamento, SpesaStato } from '@/types'

function mapCategoria(r: AirtableRecord<Record<string, unknown>>): BudgetCategoria {
  const f = r.fields
  return {
    id: r.id,
    nome: (f[FIELDS.BUDGET_CATEGORIE.NOME] as string) ?? '',
    budget_allocato: (f[FIELDS.BUDGET_CATEGORIE.BUDGET_ALLOCATO] as number) ?? 0,
    colore: (f[FIELDS.BUDGET_CATEGORIE.COLORE] as string) ?? '#EE9070',
  }
}

interface FornitoreMinimal {
  preventivo: number
  acconto_pagato: number
  budget_categoria_ids: string[]
  stato_pagamento: StatoPagamento
}

interface SpesaMinimal {
  importo: number
  stato: SpesaStato
  categoria: string
}

export async function GET() {
  try {
    const [catRecords, fornRecords, speseRecords] = await Promise.all([
      listRecords(TABLES.BUDGET_CATEGORIE),
      listRecords(TABLES.FORNITORI),
      listRecords(TABLES.SPESE),
    ])

    const categorie = catRecords.map(mapCategoria)

    const fornitori: FornitoreMinimal[] = fornRecords.map((r) => {
      const f = r.fields as Record<string, unknown>
      return {
        preventivo: (f[FIELDS.FORNITORI.PREVENTIVO] as number) ?? 0,
        acconto_pagato: (f[FIELDS.FORNITORI.ACCONTO_PAGATO] as number) ?? 0,
        budget_categoria_ids: (f[FIELDS.FORNITORI.BUDGET_CATEGORIA] as string[]) ?? [],
        stato_pagamento: (f[FIELDS.FORNITORI.STATO_PAGAMENTO] as StatoPagamento) ?? 'da_pagare',
      }
    })

    const spese: SpesaMinimal[] = speseRecords.map((r) => {
      const f = r.fields as Record<string, unknown>
      return {
        importo: (f[FIELDS.SPESE.IMPORTO] as number) ?? 0,
        stato: (f[FIELDS.SPESE.STATO] as SpesaStato) ?? 'da_pagare',
        categoria: (f[FIELDS.SPESE.CATEGORIA] as string) ?? 'Altro',
      }
    })

    const byCategory: BudgetStats[] = categorie.map((cat) => {
      const fornCat = fornitori.filter((f) => f.budget_categoria_ids.includes(cat.id))
      const impegnato = fornCat.reduce((s, f) => s + f.preventivo, 0)
      const accontiForn = fornCat.reduce((s, f) => s + f.acconto_pagato, 0)
      const spesePagate = spese
        .filter((s) => s.categoria === cat.nome && s.stato === 'pagato')
        .reduce((s, sp) => s + sp.importo, 0)
      const speso = accontiForn + spesePagate
      return { categoria: cat, speso, acconti: accontiForn, impegnato }
    })

    const budgetTotal = categorie.reduce((s, c) => s + c.budget_allocato, 0)
    const totalAccontiForn = fornitori.reduce((s, f) => s + f.acconto_pagato, 0)
    const totalSpesePagate = spese
      .filter((s) => s.stato === 'pagato')
      .reduce((s, sp) => s + sp.importo, 0)
    const spent = totalAccontiForn + totalSpesePagate
    const committed = fornitori.reduce((s, f) => s + f.preventivo, 0)

    const scadenze = speseRecords
      .map((r) => {
        const f = r.fields as Record<string, unknown>
        return {
          id: r.id,
          descrizione: (f[FIELDS.SPESE.DESCRIZIONE] as string) ?? '',
          importo: (f[FIELDS.SPESE.IMPORTO] as number) ?? 0,
          data: (f[FIELDS.SPESE.DATA] as string) ?? null,
          stato: (f[FIELDS.SPESE.STATO] as SpesaStato) ?? 'da_pagare',
        }
      })
      .filter((s) => s.stato === 'da_pagare' && s.data)
      .sort((a, b) => new Date(a.data!).getTime() - new Date(b.data!).getTime())
      .slice(0, 5)

    return NextResponse.json({ budgetTotal, spent, committed, byCategory, scadenze })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, budget_allocato } = (await request.json()) as { id: string; budget_allocato: number }
    await updateRecord(TABLES.BUDGET_CATEGORIE, id, {
      [FIELDS.BUDGET_CATEGORIE.BUDGET_ALLOCATO]: budget_allocato,
    })
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
