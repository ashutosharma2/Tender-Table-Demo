import { createTable, getCoreRowModel, type Row } from '@tanstack/react-table'
import { describe, expect, it } from 'vitest'
import type { Tender } from '../data/types.ts'
import { columns } from './columns.ts'
import { rankStrings } from './rank.ts'
import { RANKED_COLUMNS, clearRanks, setRanks } from './ranks.ts'
import { polishCompare, sortRows } from './sort.ts'

describe('polishCompare', () => {
  it('puts Polish letters in alphabet order', () => {
    expect(['Zabrze', 'Łódź', 'Lublin', 'Śląskie', 'Sopot', 'Abc'].sort(polishCompare)).toEqual(
      ['Abc', 'Lublin', 'Łódź', 'Sopot', 'Śląskie', 'Zabrze'],
    )
  })
  it('ignores case', () => {
    expect(['b', 'A'].sort(polishCompare)).toEqual(['A', 'b'])
  })
})

const t = (id: string, over: Partial<Tender>): Tender => ({
  id, title: 'T', buyer: null, city: null, province: null, type: null, cpv: null,
  published: '2024-01-01', deadline: '2024-01-10', value: null, ...over,
})
const data = [
  t('a', { city: 'Zabrze', value: 50 }),
  t('b', { city: null, value: null }),
  t('c', { city: 'Łódź', value: 900 }),
  t('d', { city: 'Lublin', value: 50 }),
  t('e', { city: null, value: 7 }),
]
const rows: Row<Tender>[] = createTable({
  data, columns, state: {}, onStateChange: () => {}, renderFallbackValue: null, getCoreRowModel: getCoreRowModel(),
}).getCoreRowModel().rows
const ids = (sorting: { id: string; desc: boolean }[]) => sortRows(rows, sorting).map((r) => r.original.id)

describe('sortRows', () => {
  it('returns the rows unchanged when nothing is sorted', () => {
    expect(sortRows(rows, [])).toBe(rows)
  })
  it('sorts text in Polish order, rows with no value last', () => {
    expect(ids([{ id: 'city', desc: false }])).toEqual(['d', 'c', 'a', 'b', 'e'])
  })
  it('keeps rows with no value last when descending too', () => {
    expect(ids([{ id: 'city', desc: true }])).toEqual(['a', 'c', 'd', 'b', 'e'])
  })
  it('sorts numbers, ties in original order, missing last', () => {
    expect(ids([{ id: 'value', desc: false }])).toEqual(['e', 'a', 'd', 'c', 'b'])
    expect(ids([{ id: 'value', desc: true }])).toEqual(['c', 'a', 'd', 'e', 'b'])
  })
  it('gives the same order from worker ranks as from the collator', () => {
    const viaCollator = [false, true].map((desc) => ids([{ id: 'city', desc }]))
    setRanks('city', rankStrings(rows.map((r) => r.getValue<string | undefined>('city'))))
    try {
      expect([false, true].map((desc) => ids([{ id: 'city', desc }]))).toEqual(viaCollator)
    } finally {
      clearRanks()
    }
  })
  it('reads each ranked column the same way the table does', () => {
    for (const [column, read] of Object.entries(RANKED_COLUMNS)) {
      expect(rows.map((r) => r.getValue(column))).toEqual(data.map(read))
    }
  })
  it('does not change the rows it was given', () => {
    const before = rows.map((r) => r.original.id)
    ids([{ id: 'value', desc: true }])
    expect(rows.map((r) => r.original.id)).toEqual(before)
  })
})
