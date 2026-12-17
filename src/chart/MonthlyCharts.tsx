import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Tender } from '../data/types.ts'
import { aggregateByMonth, type MonthPoint } from './monthly.ts'

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const full = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })

// Two single-series charts rather than one with two y-axes: the counts and the
// PLN totals are different scales, so each gets its own axis.
function MonthBars({ title, note, data, dataKey, format, unit }: {
  title: string
  note: string
  data: MonthPoint[]
  dataKey: 'count' | 'totalValue'
  format: (n: number) => string
  unit: string
}) {
  return (
    <figure className="min-w-0 flex-1" style={{ color: 'var(--chart-text)' }}>
      <figcaption className="mb-1 text-sm font-semibold text-slate-800">
        {title} <span className="font-normal text-slate-500">{note}</span>
      </figcaption>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeWidth={1} />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--chart-text)' }} tickLine={false} axisLine={{ stroke: 'var(--chart-grid)' }} minTickGap={12} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--chart-text)' }} tickLine={false} axisLine={false} width={44} tickFormatter={format} />
            <Tooltip
              cursor={{ fill: 'var(--chart-grid)', opacity: 0.5 }}
              formatter={(v) => [`${full.format(Number(v))}${unit}`, title]}
              labelFormatter={(m) => `Deadline in ${m}`}
              contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--chart-grid)' }}
              isAnimationActive={false}
            />
            <Bar dataKey={dataKey} fill="var(--chart-series)" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

/** Filtered tenders by the month their offer deadline falls in. */
export function MonthlyCharts({ tenders }: { tenders: Tender[] }) {
  const points = useMemo(() => aggregateByMonth(tenders), [tenders])
  const valued = useMemo(() => points.reduce((n, p) => n + p.valuedCount, 0), [points])

  if (points.length === 0) {
    return <p className="mb-3 rounded border border-slate-200 p-3 text-sm text-slate-500">No tenders match, so there is nothing to chart.</p>
  }

  return (
    <section aria-label="Tenders by deadline month" className="mb-3">
      <div className="flex flex-col gap-4 md:flex-row">
        <MonthBars title="Tenders closing" note="per month" data={points} dataKey="count" format={(n) => compact.format(n)} unit="" />
        <MonthBars
          title="Estimated value"
          note={`PLN per month, ${valued.toLocaleString()} rows with a value`}
          data={points}
          dataKey="totalValue"
          format={(n) => compact.format(n)}
          unit=" PLN"
        />
      </div>
      <details className="mt-1 text-xs text-slate-600">
        <summary className="cursor-pointer">Show the chart data as a table</summary>
        <table className="mt-1 w-full max-w-xl text-right tabular-nums">
          <thead>
            <tr className="text-slate-500"><th className="text-left">Deadline month</th><th>Tenders</th><th>With a value</th><th>Total value (PLN)</th></tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.month}><td className="text-left">{p.month}</td><td>{p.count.toLocaleString()}</td><td>{p.valuedCount.toLocaleString()}</td><td>{full.format(p.totalValue)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}
