import type { Tender } from '../data/types.ts'

/**
 * The string columns that get ranked, with how to read each one from a tender.
 * These must match the accessors in columns.ts (a test checks that they do).
 */
export const RANKED_COLUMNS: Record<string, (t: Tender) => string | undefined> = {
  title: (t) => t.title,
  buyer: (t) => t.buyer ?? undefined,
  city: (t) => t.city ?? undefined,
  province: (t) => t.province ?? undefined,
  type: (t) => t.type ?? undefined,
  deadline: (t) => t.deadline,
}

// Rank of every tender (by its position in the data) for each ranked column.
const ranks = new Map<string, Int32Array>()

export const getRanks = (columnId: string): Int32Array | undefined => ranks.get(columnId)
export const setRanks = (columnId: string, r: Int32Array): void => void ranks.set(columnId, r)
export const clearRanks = (): void => ranks.clear()

/**
 * Sends each ranked column's values to a worker that ranks them, and stores
 * the answers as they arrive. Until a column's ranks are back, sorting it uses
 * the collator directly (same order, slower), so nothing waits on the worker.
 * Building and sending the six arrays takes about 25 ms on the main thread.
 * Returns a function that stops the worker.
 */
export function startRanking(tenders: Tender[]): () => void {
  if (typeof Worker === 'undefined') return () => {}
  const worker = new Worker(new URL('./rankWorker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (e: MessageEvent<{ column: string; ranks: Int32Array }>) => setRanks(e.data.column, e.data.ranks)
  for (const [column, read] of Object.entries(RANKED_COLUMNS)) {
    worker.postMessage({ column, values: tenders.map(read) })
  }
  return () => worker.terminate()
}
