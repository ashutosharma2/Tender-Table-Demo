import type { TenderType } from '../data/types.ts'
import type { FilterState } from './filters.ts'

const TYPES: TenderType[] = ['Works', 'Supplies', 'Services']
const field = 'rounded border border-slate-300 px-2 py-1 text-sm'

interface Props {
  value: FilterState
  provinces: string[]
  /** Where the as-of date starts when the control is switched on: the newest publication date. */
  asOfDefault: string
  onChange: (next: FilterState) => void
}

export function Filters({ value, provinces, asOfDefault, onChange }: Props) {
  const set = <K extends keyof FilterState>(key: K, v: FilterState[K]) => onChange({ ...value, [key]: v })
  return (
    <div className="mb-3 flex flex-wrap items-end gap-3">
      <label className="flex min-w-64 flex-1 flex-col text-xs text-slate-600">
        Search title or buyer
        <input type="search" className={field} value={value.query} placeholder="e.g. droga gmina" onChange={(e) => set('query', e.target.value)} />
      </label>
      <label className="flex flex-col text-xs text-slate-600">
        Region
        <select className={field} value={value.province} onChange={(e) => set('province', e.target.value)}>
          <option value="">All regions</option>
          {provinces.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className="flex flex-col text-xs text-slate-600">
        Type (from CPV)
        <select className={field} value={value.type} onChange={(e) => set('type', e.target.value as FilterState['type'])}>
          <option value="">All types</option>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <label className="flex flex-col text-xs text-slate-600">
        Min value (PLN)
        <input type="number" min={0} className={`${field} w-32`} value={value.minValue} onChange={(e) => set('minValue', e.target.value)} />
      </label>
      <label className="flex flex-col text-xs text-slate-600">
        Max value (PLN)
        <input type="number" min={0} className={`${field} w-32`} value={value.maxValue} onChange={(e) => set('maxValue', e.target.value)} />
      </label>
      <div className="flex flex-col text-xs text-slate-600">
        <label className="flex items-center gap-1">
          <input type="checkbox" checked={value.asOf !== ''} onChange={(e) => set('asOf', e.target.checked ? asOfDefault : '')} />
          Open as of a date
        </label>
        <input
          type="date"
          aria-label="As-of date"
          disabled={value.asOf === ''}
          className={`${field} ${value.asOf === '' ? 'opacity-40' : ''}`}
          value={value.asOf || asOfDefault}
          onChange={(e) => set('asOf', e.target.value)}
        />
      </div>
    </div>
  )
}
