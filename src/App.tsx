import { useEffect, useState } from 'react'
import { loadTenders } from './data/loadTenders.ts'
import type { Tender } from './data/types.ts'
import { NaiveTable } from './naive/NaiveTable.tsx'
import { VirtualTable } from './table/VirtualTable.tsx'
import { useRoute } from './route.ts'

export function App() {
  const route = useRoute()
  const [tenders, setTenders] = useState<Tender[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadTenders().then(setTenders, (e: Error) => setError(e.message))
  }, [])

  return (
    <main className="mx-auto max-w-7xl p-6">
      <header className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Tender table demo</h1>
        <nav className="flex gap-4 text-sm">
          <a href="#/" className={route === 'table' ? 'font-semibold' : 'text-blue-700 underline'}>Virtualized</a>
          <a href="#/naive" className={route === 'naive' ? 'font-semibold' : 'text-blue-700 underline'}>Naive (all rows in the DOM)</a>
        </nav>
      </header>
      <p className="mt-2 text-slate-600">
        {error ?? (tenders ? `${tenders.length.toLocaleString()} tenders loaded.` : 'Loading tenders…')}
      </p>
      <div className="mt-4">
        {tenders && route === 'naive' && <NaiveTable tenders={tenders} />}
        {tenders && route === 'table' && <VirtualTable tenders={tenders} />}
      </div>
    </main>
  )
}
