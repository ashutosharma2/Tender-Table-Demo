import type { Tender } from './types.ts'

const GZIP_MAGIC = [0x1f, 0x8b]

/**
 * Turns the downloaded bytes into rows. The file is gzip, but some servers
 * send a .gz with `Content-Encoding: gzip`, and then fetch() has already
 * unzipped it. Checking the two magic bytes handles both cases.
 */
export async function parseTenders(bytes: Uint8Array): Promise<Tender[]> {
  const isGzip = bytes[0] === GZIP_MAGIC[0] && bytes[1] === GZIP_MAGIC[1]
  const body = isGzip
    ? new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
    : new Blob([bytes as BlobPart]).stream()
  const rows: unknown = await new Response(body).json()
  if (!Array.isArray(rows)) throw new Error('tenders.json.gz is not a JSON array')
  return rows as Tender[]
}

export async function loadTenders(url = `${import.meta.env.BASE_URL}tenders.json.gz`): Promise<Tender[]> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load ${url}: ${res.status}`)
  return parseTenders(new Uint8Array(await res.arrayBuffer()))
}
