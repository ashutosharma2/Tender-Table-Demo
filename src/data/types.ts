export type TenderType = 'Works' | 'Supplies' | 'Services'

/** One contract notice, exactly as scripts/make_slice.py writes it. */
export interface Tender {
  id: string
  title: string
  buyer: string | null
  city: string | null
  /** Voivodeship name. Null when the notice has no province. */
  province: string | null
  /** Derived from the first CPV division, not a field the notice carries. */
  type: TenderType | null
  /** First 8-digit CPV code. */
  cpv: string | null
  /** Publication date, YYYY-MM-DD. */
  published: string
  /** Offer submission deadline, YYYY-MM-DD. */
  deadline: string
  /** Estimated value in PLN. Null for 91% of rows. */
  value: number | null
}
