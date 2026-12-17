import type { Tender } from '../data/types.ts'
import { formatText, formatValue } from '../data/format.ts'

/**
 * The "before" version: every row is a real <tr> in the DOM. Same columns and
 * row height as the virtualized table, so the two can be compared fairly.
 */
export function NaiveTable({ tenders }: { tenders: Tender[] }) {
  return (
    <div className="h-[70vh] overflow-auto rounded border border-slate-300">
      <table className="w-full table-fixed border-collapse text-sm">
        <thead className="sticky top-0 bg-slate-100 text-left">
          <tr className="h-9">
            <th className="w-[38%] px-2">Title</th>
            <th className="w-[20%] px-2">Buyer</th>
            <th className="w-[10%] px-2">City</th>
            <th className="w-[10%] px-2">Province</th>
            <th className="w-[8%] px-2">Type</th>
            <th className="w-[7%] px-2">Deadline</th>
            <th className="w-[7%] px-2 text-right">Value (PLN)</th>
          </tr>
        </thead>
        <tbody>
          {tenders.map((t) => (
            <tr key={t.id} className="h-9 border-t border-slate-200">
              <td className="truncate px-2" title={t.title}>{t.title}</td>
              <td className="truncate px-2">{formatText(t.buyer)}</td>
              <td className="truncate px-2">{formatText(t.city)}</td>
              <td className="truncate px-2">{formatText(t.province)}</td>
              <td className="truncate px-2">{formatText(t.type)}</td>
              <td className="truncate px-2">{t.deadline}</td>
              <td className="truncate px-2 text-right tabular-nums">{formatValue(t.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
