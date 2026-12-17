import { polishCompare } from './collator.ts'

/**
 * Turns strings into small integers that order the same way the Polish
 * collator does: a lower rank sorts first. Strings the collator treats as
 * equal share a rank, and a missing value gets -1. The collator runs once per
 * distinct string here, so a later sort only compares integers.
 */
export function rankStrings(values: (string | undefined)[]): Int32Array {
  const distinct = [...new Set(values.filter((v): v is string => v !== undefined))].sort(polishCompare)
  const rankOf = new Map<string, number>()
  let rank = -1
  distinct.forEach((s, i) => {
    if (i === 0 || polishCompare(distinct[i - 1], s) !== 0) rank++
    rankOf.set(s, rank)
  })
  return Int32Array.from(values, (v) => (v === undefined ? -1 : rankOf.get(v)!))
}
