import type { Tender, TenderType } from '../data/types.ts'

export interface FilterState {
  query: string
  province: string
  type: '' | TenderType
  /** PLN bounds as typed. Empty string means no bound. */
  minValue: string
  maxValue: string
}

export const emptyFilters: FilterState = { query: '', province: '', type: '', minValue: '', maxValue: '' }

/** Lower-cased "title buyer" for each row, built once so a keystroke only runs includes(). */
export function buildSearchIndex(tenders: Tender[]): string[] {
  return tenders.map((t) => `${t.title} ${t.buyer ?? ''}`.toLocaleLowerCase('pl'))
}

function parseBound(text: string): number | null {
  if (text.trim() === '') return null
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}

/**
 * Applies every filter to the rows. A search matches when every word appears
 * in the title or the buyer. A value bound drops rows with no estimated value.
 */
export function filterTenders(tenders: Tender[], index: string[], f: FilterState): Tender[] {
  const words = f.query.toLocaleLowerCase('pl').split(/\s+/).filter(Boolean)
  const min = parseBound(f.minValue)
  const max = parseBound(f.maxValue)
  if (!words.length && !f.province && !f.type && min === null && max === null) return tenders

  return tenders.filter((t, i) => {
    if (f.province && t.province !== f.province) return false
    if (f.type && t.type !== f.type) return false
    if (min !== null && (t.value === null || t.value < min)) return false
    if (max !== null && (t.value === null || t.value > max)) return false
    return words.every((w) => index[i].includes(w))
  })
}
