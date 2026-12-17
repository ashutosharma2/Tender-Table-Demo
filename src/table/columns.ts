import { createColumnHelper, type CellContext, type SortingFn } from '@tanstack/react-table'
import type { Tender } from '../data/types.ts'
import { formatValue } from '../data/format.ts'
import { polishCompare } from './sort.ts'

const col = createColumnHelper<Tender>()

const text: SortingFn<Tender> = (a, b, id) => polishCompare(String(a.getValue(id)), String(b.getValue(id)))
const dash = (info: CellContext<Tender, string | undefined>) => info.getValue() ?? '—'

/**
 * Defined once at module level, so the array never changes identity and
 * TanStack Table does no work to rebuild columns when the data or the
 * filters change.
 *
 * Missing values are `undefined` in the accessor so `sortUndefined: 'last'`
 * keeps them at the bottom whichever way the column is sorted.
 */
export const columns = [
  col.accessor('title', { header: 'Title', sortingFn: text, meta: { width: '32%' } }),
  col.accessor((t) => t.buyer ?? undefined, { id: 'buyer', header: 'Buyer', cell: dash, sortingFn: text, sortUndefined: 'last', meta: { width: '20%' } }),
  col.accessor((t) => t.city ?? undefined, { id: 'city', header: 'City', cell: dash, sortingFn: text, sortUndefined: 'last', meta: { width: '11%' } }),
  col.accessor((t) => t.province ?? undefined, { id: 'province', header: 'Province', cell: dash, sortingFn: text, sortUndefined: 'last', meta: { width: '11%' } }),
  col.accessor((t) => t.type ?? undefined, { id: 'type', header: 'Type', cell: dash, sortingFn: text, sortUndefined: 'last', meta: { width: '8%' } }),
  col.accessor('deadline', { header: 'Deadline', sortingFn: 'basic', meta: { width: '9%' } }),
  col.accessor((t) => t.value ?? undefined, {
    id: 'value',
    header: 'Value (PLN)',
    cell: (info) => formatValue(info.getValue() ?? null),
    sortingFn: 'basic',
    sortUndefined: 'last',
    sortDescFirst: true,
    meta: { width: '9%', align: 'right' },
  }),
]
