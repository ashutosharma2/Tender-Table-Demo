import { useEffect, useState } from 'react'
import { loadTenders } from './data/loadTenders.ts'
import type { Tender } from './data/types.ts'

export function App() {
  const [tenders, setTenders] = useState<Tender[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadTenders().then(setTenders, (e: Error) => setError(e.message))
  }, [])

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-2xl font-semibold">Tender table demo</h1>
      <p className="mt-2 text-slate-600">
        {error ?? (tenders ? `${tenders.length.toLocaleString()} tenders loaded.` : 'Loading tenders…')}
      </p>
    </main>
  )
}
