import { describe, expect, it } from 'vitest'
import { formatText, formatValue } from './format.ts'

describe('format', () => {
  it('shows a dash for a missing value', () => {
    expect(formatValue(null)).toBe('—')
  })

  it('rounds to whole zloty', () => {
    expect(formatValue(292777.78).replace(/\s/g, '')).toBe('292778')
  })

  it('shows a dash for missing text', () => {
    expect(formatText(null)).toBe('—')
    expect(formatText('Kraków')).toBe('Kraków')
  })
})
