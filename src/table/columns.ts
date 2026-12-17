import { createColumnHelper } from '@tanstack/react-table'
import { formatText, formatValue } from '../data/format.ts'
import type { Tender } from '../data/types.ts'

const col = createColumnHelper<Tender>()

/**
 * Defined once at module level, so the array never changes identity and
 * TanStack Table does no work to rebuild columns when the data or the
 * filters change.
 */
export const columns = [
  col.accessor('title', { header: 'Title', meta: { width: '32%' } }),
  col.accessor((t) => formatText(t.buyer), { id: 'buyer', header: 'Buyer', meta: { width: '20%' } }),
  col.accessor((t) => formatText(t.city), { id: 'city', header: 'City', meta: { width: '11%' } }),
  col.accessor((t) => formatText(t.province), { id: 'province', header: 'Province', meta: { width: '11%' } }),
  col.accessor((t) => formatText(t.type), { id: 'type', header: 'Type', meta: { width: '8%' } }),
  col.accessor('deadline', { header: 'Deadline', meta: { width: '9%' } }),
  col.accessor('value', {
    header: 'Value (PLN)',
    cell: (info) => formatValue(info.getValue()),
    meta: { width: '9%', align: 'right' },
  }),
]
