import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

// The expected answers come straight from the data file, not from the app.
interface Row { title: string; buyer: string | null; deadline: string; value: number | null }
const rows: Row[] = JSON.parse(gunzipSync(readFileSync('public/tenders.json.gz')).toString())
const total = rows.length.toLocaleString('en-US')

test.beforeEach(async ({ page }) => {
  await page.goto('/#/')
  await expect(page.getByTestId('row-count')).toHaveText(`${total} of ${total} tenders`)
})

test('virtualization: the count says 50,000 while only a few rows are in the DOM', async ({ page }) => {
  expect(rows).toHaveLength(50_000)
  const inDom = await page.locator('[data-row]').count()
  expect(inDom).toBeGreaterThan(0)
  expect(inDom).toBeLessThan(100)
})

test('search: typing narrows the table to the tenders that match every word', async ({ page }) => {
  const words = ['droga', 'gmina']
  const expected = rows.filter((r) => {
    const hay = `${r.title} ${r.buyer ?? ''}`.toLocaleLowerCase('pl')
    return words.every((w) => hay.includes(w))
  }).length
  expect(expected).toBeGreaterThan(0)

  await page.getByPlaceholder('e.g. droga gmina').fill(words.join(' '))
  await expect(page.getByTestId('row-count')).toHaveText(`${expected.toLocaleString('en-US')} of ${total} tenders`)
  expect(await page.locator('[data-row]').count()).toBeLessThan(100)

  const firstRow = (await page.locator('[data-row]').first().innerText()).toLocaleLowerCase('pl')
  for (const w of words) expect(firstRow).toContain(w)
})

test('sort: a column sorts ascending then descending, with the first row from the data', async ({ page }) => {
  const deadlines = rows.map((r) => r.deadline).sort()
  const firstDeadline = () => page.locator('[data-row]').first().getByRole('cell').nth(5)

  await page.getByTestId('sort-deadline').click()
  await expect(firstDeadline()).toHaveText(deadlines[0])
  await page.getByTestId('sort-deadline').click()
  await expect(firstDeadline()).toHaveText(deadlines.at(-1)!)

  // Value starts at the largest; the formatted number carries spaces, so compare digits only.
  const top = Math.max(...rows.map((r) => r.value ?? -Infinity))
  await page.getByTestId('sort-value').click()
  const firstValue = page.locator('[data-row]').first().getByRole('cell').nth(6)
  await expect(async () => {
    expect((await firstValue.innerText()).replace(/\D/g, '')).toBe(String(Math.round(top)))
  }).toPass()
})

test('scroll: reaching the end shows the last tender and the DOM stays small', async ({ page }) => {
  await page.getByTestId('scroller').evaluate((el) => { el.scrollTop = el.scrollHeight })
  const last = page.locator('[data-row][aria-rowindex="50001"]') // header is row 1, so tender 50,000 is row 50,001
  await expect(last).toBeVisible()
  await expect(last.getByRole('cell').first()).toHaveText(rows.at(-1)!.title)
  expect(await page.locator('[data-row]').count()).toBeLessThan(100)
})
