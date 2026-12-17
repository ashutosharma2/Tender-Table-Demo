import type { Row, SortingState } from '@tanstack/react-table'
import type { Tender } from '../data/types.ts'

const collator = new Intl.Collator('pl')

/** Polish alphabetical order: Ł sorts after L, Ś after S, not after Z as plain < would put them. */
export function polishCompare(a: string, b: string): number {
  return collator.compare(a, b)
}

function compareValues(x: unknown, y: unknown): number {
  return typeof x === 'number' ? x - (y as number) : polishCompare(String(x), String(y))
}

/**
 * Sorts a list of table rows by the first sort in `sorting`. Rows with no value
 * for that column stay last in both directions. Ties keep their incoming order
 * (Array.sort is stable), which is the original data order.
 */
export function sortRows(rows: Row<Tender>[], sorting: SortingState): Row<Tender>[] {
  const sort = sorting[0]
  if (!sort) return rows
  const dir = sort.desc ? -1 : 1
  return [...rows].sort((a, b) => {
    const x = a.getValue(sort.id)
    const y = b.getValue(sort.id)
    if (x === undefined || y === undefined) return x === y ? 0 : x === undefined ? 1 : -1
    return dir * compareValues(x, y)
  })
}
