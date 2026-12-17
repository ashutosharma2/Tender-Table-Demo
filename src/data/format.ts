const pln = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 })

/** Estimated value in PLN, or an em dash when the notice has none. */
export function formatValue(value: number | null): string {
  return value === null ? '—' : pln.format(value)
}

export function formatText(text: string | null): string {
  return text ?? '—'
}
