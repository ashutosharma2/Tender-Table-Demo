import { useEffect, useState } from 'react'
import { loadTenders } from './data/loadTenders.ts'
import type { Tender } from './data/types.ts'
import { Explorer } from './table/Explorer.tsx'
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
        {tenders && <Explorer key={route} tenders={tenders} naive={route === 'naive'} />}
      </div>
      <footer className="mt-8 border-t border-slate-200 pt-4 text-xs text-slate-500">
        Data: real Polish public procurement notices (2024), from the{' '}
        <a className="underline" href="https://github.com/atlasprzetargow/polish-tenders-dataset">Polish Public Tenders Dataset</a>{' '}
        by <a className="underline" href="https://atlasprzetargow.pl">Atlas Przetargów</a>, licensed{' '}
        <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Titles and buyers are in
        Polish. Every deadline is in the past, so use &ldquo;Open as of a date&rdquo; to see what was open on a given day.
      </footer>
    </main>
  )
}
