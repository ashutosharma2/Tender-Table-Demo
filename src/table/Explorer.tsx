import { useDeferredValue, useMemo, useState } from 'react'
import { MonthlyCharts } from '../chart/MonthlyCharts.tsx'
import type { Tender } from '../data/types.ts'
import { Filters } from './Filters.tsx'
import { buildSearchIndex, emptyFilters, filterTenders, type FilterState } from './filters.ts'
import { VirtualTable } from './VirtualTable.tsx'

export function Explorer({ tenders }: { tenders: Tender[] }) {
  const [filters, setFilters] = useState<FilterState>(emptyFilters)
  // The inputs update at once; the table follows the deferred copy, so React can
  // keep typing responsive and filter 50,000 rows in a lower-priority render.
  const deferred = useDeferredValue(filters)

  const index = useMemo(() => buildSearchIndex(tenders), [tenders])
  const provinces = useMemo(
    () => [...new Set(tenders.map((t) => t.province).filter((p): p is string => p !== null))].sort((a, b) => a.localeCompare(b, 'pl')),
    [tenders],
  )
  const visible = useMemo(() => filterTenders(tenders, index, deferred), [tenders, index, deferred])

  return (
    <>
      <Filters value={filters} provinces={provinces} onChange={setFilters} />
      <MonthlyCharts tenders={visible} />
      <VirtualTable tenders={visible} total={tenders.length} />
    </>
  )
}
