import { createColumnHelper, type CellContext } from '@tanstack/react-table'
import type { Tender } from '../data/types.ts'
import { formatValue } from '../data/format.ts'

const col = createColumnHelper<Tender>()

const dash = (info: CellContext<Tender, string | undefined>) => info.getValue() ?? '—'

/**
 * Defined once at module level, so the array never changes identity and
 * TanStack Table does no work to rebuild columns when the data or the
 * filters change.
 *
 * Missing values are `undefined` in the accessor; sortRows keeps them at the
 * bottom whichever way the column is sorted.
 */
export const columns = [
  col.accessor('title', { header: 'Title', meta: { width: '32%' } }),
  col.accessor((t) => t.buyer ?? undefined, { id: 'buyer', header: 'Buyer', cell: dash, meta: { width: '20%' } }),
  col.accessor((t) => t.city ?? undefined, { id: 'city', header: 'City', cell: dash, meta: { width: '11%' } }),
  col.accessor((t) => t.province ?? undefined, { id: 'province', header: 'Province', cell: dash, meta: { width: '11%' } }),
  col.accessor((t) => t.type ?? undefined, { id: 'type', header: 'Type', cell: dash, meta: { width: '8%' } }),
  col.accessor('deadline', { header: 'Deadline', meta: { width: '9%' } }),
  col.accessor((t) => t.value ?? undefined, {
    id: 'value',
    header: 'Value (PLN)',
    cell: (info) => formatValue(info.getValue() ?? null),
   
   
    sortDescFirst: true,
    meta: { width: '9%', align: 'right' },
  }),
]
