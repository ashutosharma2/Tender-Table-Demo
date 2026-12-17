import type { Tender } from '../data/types.ts'

export interface MonthPoint {
  /** YYYY-MM of the offer deadline. */
  month: string
  count: number
  /** Rows in this month that have an estimated value. */
  valuedCount: number
  /** Sum of those values, in PLN. */
  totalValue: number
}

function nextMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
}

/**
 * One pass over the rows gives one point per deadline month, with empty months
 * between the first and last filled in as zero so the axis has no gaps. The
 * charts get about two dozen points, never the 50,000 rows.
 */
export function aggregateByMonth(tenders: Tender[]): MonthPoint[] {
  const byMonth = new Map<string, MonthPoint>()
  for (const t of tenders) {
    const month = t.deadline.slice(0, 7)
    let p = byMonth.get(month)
    if (!p) byMonth.set(month, (p = { month, count: 0, valuedCount: 0, totalValue: 0 }))
    p.count++
    if (t.value !== null) {
      p.valuedCount++
      p.totalValue += t.value
    }
  }
  if (byMonth.size === 0) return []

  const months = [...byMonth.keys()].sort()
  const points: MonthPoint[] = []
  for (let m = months[0]; m <= months[months.length - 1]; m = nextMonth(m)) {
    points.push(byMonth.get(m) ?? { month: m, count: 0, valuedCount: 0, totalValue: 0 })
  }
  return points
}
