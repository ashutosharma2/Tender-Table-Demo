import { describe, expect, it } from 'vitest'
import type { Tender } from '../data/types.ts'
import { aggregateByMonth } from './monthly.ts'

const t = (deadline: string, value: number | null): Tender => ({
  id: deadline + value, title: 't', buyer: null, city: null, province: null, type: null,
  cpv: null, published: '2024-01-01', deadline, value,
})

describe('aggregateByMonth', () => {
  it('returns nothing for no rows', () => {
    expect(aggregateByMonth([])).toEqual([])
  })
  it('counts rows and sums only the values that exist', () => {
    const [jan] = aggregateByMonth([t('2024-01-05', 100), t('2024-01-20', null), t('2024-01-31', 50)])
    expect(jan).toEqual({ month: '2024-01', count: 3, valuedCount: 2, totalValue: 150 })
  })
  it('fills empty months, across a year boundary', () => {
    const points = aggregateByMonth([t('2024-11-10', 1), t('2025-02-03', 2)])
    expect(points.map((p) => [p.month, p.count])).toEqual([
      ['2024-11', 1], ['2024-12', 0], ['2025-01', 0], ['2025-02', 1],
    ])
  })
})
