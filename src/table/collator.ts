const collator = new Intl.Collator('pl')

/** Polish alphabetical order: Ł sorts after L, Ś after S, not after Z as plain < would put them. */
export function polishCompare(a: string, b: string): number {
  return collator.compare(a, b)
}
