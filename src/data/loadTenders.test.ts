import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { parseTenders } from './loadTenders.ts'

const row = {
  id: '2024/BZP 1', title: 'Dostawa worków', buyer: 'Gmina X', city: 'X', province: 'Śląskie',
  type: 'Supplies', cpv: '19520000', published: '2024-01-02', deadline: '2024-01-10', value: null,
}
const json = new TextEncoder().encode(JSON.stringify([row]))

describe('parseTenders', () => {
  it('unzips gzip bytes', async () => {
    expect(await parseTenders(gzipSync(json))).toEqual([row])
  })

  it('accepts bytes the server already unzipped', async () => {
    expect(await parseTenders(json)).toEqual([row])
  })

  it('rejects JSON that is not an array', async () => {
    await expect(parseTenders(new TextEncoder().encode('{}'))).rejects.toThrow('not a JSON array')
  })

  it('reads the real 50,000-row slice', async () => {
    const rows = await parseTenders(readFileSync('public/tenders.json.gz'))
    expect(rows).toHaveLength(50_000)
    expect(new Set(rows.map((r) => r.id)).size).toBe(50_000)
    expect(rows.every((r) => r.title && r.published && r.deadline)).toBe(true)
    expect(rows.filter((r) => r.value !== null)).toHaveLength(4_510)
  })
})
