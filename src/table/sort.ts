import type { Row, SortingState } from '@tanstack/react-table'
import type { Tender } from '../data/types.ts'

const collator = new Intl.Collator('pl')

/** Polish alphabetical order: Ł sorts after L, Ś after S, not after Z as plain < would put them. */
export function polishCompare(a: string, b: string): number {
  return collator.compare(a, b)
}

/**
 * Sorts a list of table rows by the first sort in `sorting`. Rows with no value
 * for that column stay last in both directions. Ties keep their incoming order
 * (Array.sort is stable), which is the original data order.
 *
 * Each row's value is read once into `keys`, and the sort moves row numbers
 * around: asking each row for its value on every comparison (about 1.6 million
 * calls for 50,000 rows) cost more than the Polish collation itself.
 */
export function sortRows(rows: Row<Tender>[], sorting: SortingState): Row<Tender>[] {
  const sort = sorting[0]
  if (!sort) return rows
  const dir = sort.desc ? -1 : 1
  const keys = rows.map((r) => r.getValue(sort.id))
  const order = Array.from(rows.keys())
  order.sort((i, j) => {
    const x = keys[i]
    const y = keys[j]
    if (x === undefined || y === undefined) return x === y ? 0 : x === undefined ? 1 : -1
    return dir * (typeof x === 'number' ? x - (y as number) : collator.compare(String(x), String(y)))
  })
  return order.map((i) => rows[i])
}
