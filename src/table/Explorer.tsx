import { useDeferredValue, useMemo, useState } from 'react'
import { MonthlyCharts } from '../chart/MonthlyCharts.tsx'
import type { Tender } from '../data/types.ts'
import { Filters } from './Filters.tsx'
import { buildSearchIndex, emptyFilters, filterTenders, type FilterState } from './filters.ts'
import { NaiveTable } from '../naive/NaiveTable.tsx'
import { useTenderRows } from './useTenderRows.ts'
import { VirtualTable } from './VirtualTable.tsx'

/** `naive` swaps the virtualized table for the all-rows-in-the-DOM one; everything else is identical. */
export function Explorer({ tenders, naive = false }: { tenders: Tender[]; naive?: boolean }) {
  const [filters, setFilters] = useState<FilterState>(emptyFilters)
  // The inputs update at once; the table follows the deferred copy, so React can
  // keep typing responsive and filter 50,000 rows in a lower-priority render.
  const deferred = useDeferredValue(filters)

  const index = useMemo(() => buildSearchIndex(tenders), [tenders])
  const provinces = useMemo(
    () => [...new Set(tenders.map((t) => t.province).filter((p): p is string => p !== null))].sort((a, b) => a.localeCompare(b, 'pl')),
    [tenders],
  )
  // Every deadline is in the past, so "open" needs a date. It starts at the newest publication date.
  const asOfDefault = useMemo(() => tenders.reduce((max, t) => (t.published > max ? t.published : max), ''), [tenders])
  const visible = useMemo(() => filterTenders(tenders, index, deferred), [tenders, index, deferred])

  const { table, rows } = useTenderRows(tenders, visible)

  return (
    <>
      <Filters value={filters} provinces={provinces} asOfDefault={asOfDefault} onChange={setFilters} />
      <MonthlyCharts tenders={visible} />
      {naive ? <NaiveTable table={table} rows={rows} total={tenders.length} /> : <VirtualTable table={table} rows={rows} total={tenders.length} />}
    </>
  )
}
