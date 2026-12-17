import { getCoreRowModel, useReactTable, type SortingState } from '@tanstack/react-table'
import { useEffect, useMemo, useState } from 'react'
import type { Tender } from '../data/types.ts'
import { columns } from './columns.ts'
import { startRanking } from './ranks.ts'
import { sortRows } from './sort.ts'

/**
 * TanStack Table gets all 50,000 tenders, and the same array every time, so it
 * builds its row objects once. (Giving it a new, filtered array on each
 * keystroke made it rebuild about 49,000 rows, with their closures, per
 * keystroke: roughly half of the first search keystroke's time.) Filtering
 * and sorting then work on lists of those existing rows.
 *
 * `visible` is the filtered tenders, in original order.
 */
export function useTenderRows(all: Tender[], visible: Tender[]) {
  const [sorting, setSorting] = useState<SortingState>([])
  const table = useReactTable({
    data: all,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    manualSorting: true, // sortRows does the sorting; the table only keeps the sort state
    getCoreRowModel: getCoreRowModel(),
  })

  const coreRows = table.getCoreRowModel().rows
  const rowOf = useMemo(() => new Map(coreRows.map((r) => [r.original, r])), [coreRows])
  // Rank the text columns in a worker, so a first sort on them is quick.
  useEffect(() => startRanking(all), [all])

  const rows = useMemo(() => sortRows(visible.map((t) => rowOf.get(t)!), sorting), [visible, rowOf, sorting])
  return { table, rows }
}
