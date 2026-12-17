import { rankStrings } from './rank.ts'

// Runs off the main thread, so the roughly 230 ms the collator needs to order
// 50,000 titles never blocks typing or scrolling.
interface Scope {
  onmessage: ((e: MessageEvent<{ column: string; values: (string | undefined)[] }>) => void) | null
  postMessage: (message: unknown, transfer: Transferable[]) => void
}
const scope = self as unknown as Scope

scope.onmessage = (e) => {
  const ranks = rankStrings(e.data.values)
  scope.postMessage({ column: e.data.column, ranks }, [ranks.buffer])
}
