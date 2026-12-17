import { describe, expect, it } from 'vitest'
import type { Tender } from '../data/types.ts'
import { buildSearchIndex, emptyFilters, filterTenders } from './filters.ts'

const t = (over: Partial<Tender>): Tender => ({
  id: 'x', title: 'Title', buyer: 'Buyer', city: 'C', province: 'Śląskie', type: 'Works',
  cpv: '45000000', published: '2024-01-02', deadline: '2024-01-10', value: null, ...over,
})
const rows = [
  t({ id: '1', title: 'Budowa drogi gminnej', buyer: 'Gmina Łąka', province: 'Śląskie', type: 'Works', value: 500_000, published: '2024-01-02', deadline: '2024-01-10' }),
  t({ id: '2', title: 'Dostawa worków', buyer: 'Zakład Komunalny', province: 'Mazowieckie', type: 'Supplies', value: 20_000, published: '2024-01-08', deadline: '2024-02-01' }),
  t({ id: '3', title: 'Usługi sprzątania', buyer: 'Gmina Łąka', province: 'Śląskie', type: 'Services', value: null, published: '2024-03-01', deadline: '2024-03-15' }),
]
const index = buildSearchIndex(rows)
const ids = (f: Partial<typeof emptyFilters>) => filterTenders(rows, index, { ...emptyFilters, ...f }).map((r) => r.id)

describe('filterTenders', () => {
  it('returns the same array when nothing is set', () => {
    expect(filterTenders(rows, index, emptyFilters)).toBe(rows)
  })
  it('searches title and buyer, ignoring case', () => {
    expect(ids({ query: 'DROGI' })).toEqual(['1'])
    expect(ids({ query: 'komunalny' })).toEqual(['2'])
  })
  it('matches Polish capitals', () => {
    expect(ids({ query: 'łąka' })).toEqual(['1', '3'])
    expect(ids({ query: 'ŁĄKA' })).toEqual(['1', '3'])
  })
  it('needs every word to match', () => {
    expect(ids({ query: 'gmina budowa' })).toEqual(['1'])
    expect(ids({ query: 'gmina worków' })).toEqual([])
  })
  it('filters by province and type', () => {
    expect(ids({ province: 'Śląskie' })).toEqual(['1', '3'])
    expect(ids({ type: 'Supplies' })).toEqual(['2'])
  })
  it('applies value bounds and drops rows with no value', () => {
    expect(ids({ minValue: '100000' })).toEqual(['1'])
    expect(ids({ maxValue: '100000' })).toEqual(['2'])
    expect(ids({ minValue: '1', maxValue: '1000000' })).toEqual(['1', '2'])
  })
  it('ignores a bound that is not a number', () => {
    expect(ids({ minValue: 'abc' })).toEqual(['1', '2', '3'])
  })
  it('as-of keeps tenders open that day, ends included', () => {
    expect(ids({ asOf: '2024-01-09' })).toEqual(['1', '2'])
    expect(ids({ asOf: '2024-01-10' })).toEqual(['1', '2'])
    expect(ids({ asOf: '2024-01-11' })).toEqual(['2'])
    expect(ids({ asOf: '2024-01-08' })).toEqual(['1', '2'])
    expect(ids({ asOf: '2024-01-07' })).toEqual(['1'])
  })
  it('as-of drops tenders not yet published or already closed', () => {
    expect(ids({ asOf: '2024-02-15' })).toEqual([])
    expect(ids({ asOf: '2024-03-10' })).toEqual(['3'])
  })
  it('combines filters', () => {
    expect(ids({ province: 'Śląskie', query: 'gmina', type: 'Works' })).toEqual(['1'])
  })
})
