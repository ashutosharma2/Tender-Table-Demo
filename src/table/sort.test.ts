import { describe, expect, it } from 'vitest'
import { polishCompare } from './sort.ts'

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
