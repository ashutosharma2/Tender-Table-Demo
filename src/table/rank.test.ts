import { describe, expect, it } from 'vitest'
import { rankStrings } from './rank.ts'

describe('rankStrings', () => {
  it('ranks in Polish alphabet order', () => {
    const values = ['Zabrze', 'Łódź', 'Lublin', 'Śląskie', 'Sopot', 'Abc']
    const ranks = rankStrings(values)
    expect(values.map((_, i) => i).sort((a, b) => ranks[a] - ranks[b]).map((i) => values[i])).toEqual(
      ['Abc', 'Lublin', 'Łódź', 'Sopot', 'Śląskie', 'Zabrze'],
    )
  })
  it('gives equal strings and strings the collator treats as equal the same rank', () => {
    const ranks = rankStrings(['b', 'a', 'b', 'A'])
    expect(ranks[0]).toBe(ranks[2])
    expect(ranks[1]).not.toBe(ranks[0])
  })
  it('marks missing values -1', () => {
    expect([...rankStrings(['x', undefined, 'a'])]).toEqual([1, -1, 0])
  })
})
