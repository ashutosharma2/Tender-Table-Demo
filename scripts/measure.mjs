// Measures /#/ (virtualized) and /#/naive as set out in docs/adr/003-measurement-method.md.
//   npm run build && npm run measure
// Writes measurements/results.json. Every figure is the median of RUNS runs.
//   MEASURE_PAGES=virtualized MEASURE_OUT=/tmp/try.json npm run measure   (quick check of one page)
//   MEASURE_RUNS=10 raises the number of runs per page (default 3)
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import { gunzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'

const RUNS = Number(process.env.MEASURE_RUNS ?? 3)
const PAGES = (process.env.MEASURE_PAGES ?? 'virtualized,naive').split(',')
const OUT = process.env.MEASURE_OUT ?? 'measurements/results.json'
const PORT = 4173
const BASE = `http://localhost:${PORT}/`
const CHROME = process.env.CHROMIUM_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined)
const PREFIXES = ['d', 'dr', 'dro', 'drog', 'droga']
const SORT_COLUMNS = ['title', 'buyer', 'value', 'deadline']
const SCROLL = { frames: 600, step: 1200 }

if (!existsSync('dist/index.html')) throw new Error('Run `npm run build` first.')

// Expected result counts, worked out here from the data file with the same rule
// the app uses, so the page is timed until it shows the right number.
const rows = JSON.parse(gunzipSync(readFileSync('public/tenders.json.gz')))
const haystack = rows.map((r) => `${r.title} ${r.buyer ?? ''}`.toLocaleLowerCase('pl'))
const expected = PREFIXES.map((p) => haystack.filter((h) => h.includes(p)).length)
const steps = [50000, ...expected]
if (new Set(steps).size !== steps.length) throw new Error(`Search prefixes must each change the count: ${steps}`)

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const round = (n) => Math.round(n * 10) / 10

// Runs inside the page. Resolves with ms from `act()` until `done()` is true and two frames have passed.
const harness = `
  window.__timeUntil = (act, done) => new Promise((resolve, reject) => {
    const t0 = performance.now()
    act()
    const tick = () => {
      if (performance.now() - t0 > 120000) return reject(new Error('timed out'))
      if (!done()) return requestAnimationFrame(tick)
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now() - t0)))
    }
    requestAnimationFrame(tick)
  })
  window.__firstRow = new Promise((resolve) => {
    const check = () => {
      if (!document.querySelector('[data-row]')) return false
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now())))
      return true
    }
    new MutationObserver((_, obs) => { if (check()) obs.disconnect() }).observe(document, { childList: true, subtree: true })
  })
`

async function measureRun(browser, route) {
  const context = await browser.newContext({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  await page.addInitScript(harness)
  await page.goto(BASE + route, { waitUntil: 'commit' })

  const firstRenderMs = await page.evaluate(() => window.__firstRow)
  await page.waitForTimeout(500)
  const dom = await page.evaluate(() => ({
    domNodes: document.querySelectorAll('*').length,
    rowsInDom: document.querySelectorAll('[data-row]').length,
    countText: document.querySelector('[data-testid=row-count]').textContent,
  }))

  // Scroll: fixed step per frame, gap between frames recorded.
  const frames = await page.evaluate(({ frames, step }) => new Promise((resolve) => {
    const scroller = document.querySelector('[data-testid=scroller]')
    const gaps = []
    let last = performance.now(), n = 0
    const tick = (now) => {
      gaps.push(now - last); last = now
      scroller.scrollTop += step
      if (++n < frames) requestAnimationFrame(tick); else resolve(gaps.slice(1))
    }
    requestAnimationFrame(tick)
  }), SCROLL)
  const sortedGaps = [...frames].sort((a, b) => a - b)
  const scroll = {
    frames: frames.length,
    medianMs: round(median(frames)),
    p95Ms: round(sortedGaps[Math.floor(sortedGaps.length * 0.95)]),
    maxMs: round(sortedGaps.at(-1)),
    over33Pct: round((frames.filter((g) => g > 33.3).length / frames.length) * 100),
  }
  await page.evaluate(() => { document.querySelector('[data-testid=scroller]').scrollTop = 0 })

  // Search: one letter at a time, each timed until the exact expected count shows.
  const searchMs = []
  for (let i = 0; i < PREFIXES.length; i++) {
    const ms = await page.evaluate(({ value, count }) => {
      const input = document.querySelector('input[type=search]')
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
      const text = () => document.querySelector('[data-testid=row-count]').textContent
      return window.__timeUntil(
        () => { setter.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })) },
        () => text().startsWith(count.toLocaleString('en') + ' of '),
      )
    }, { value: PREFIXES[i], count: expected[i] })
    searchMs.push(round(ms))
  }
  // Back to all 50,000 rows (not timed).
  await page.evaluate(() => {
    const input = document.querySelector('input[type=search]')
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.waitForFunction(() => document.querySelector('[data-testid=row-count]').textContent.startsWith('50,000 of'))

  // Sort: first click on each column, timed until its header reports the new order.
  const sortMs = {}
  for (const col of SORT_COLUMNS) {
    sortMs[col] = round(await page.evaluate((id) => {
      const button = document.querySelector(`[data-testid=sort-${id}]`)
      const header = button.closest('[aria-sort]')
      return window.__timeUntil(() => button.click(), () => header.getAttribute('aria-sort') !== 'none')
    }, col))
  }

  await context.close()
  return { firstRenderMs: round(firstRenderMs), ...dom, scroll, searchMs, searchWorstMs: Math.max(...searchMs), sortMs }
}

function summarize(runs) {
  return {
    rowsInDom: median(runs.map((r) => r.rowsInDom)),
    domNodes: median(runs.map((r) => r.domNodes)),
    firstRenderMs: round(median(runs.map((r) => r.firstRenderMs))),
    searchWorstMs: round(median(runs.map((r) => r.searchWorstMs))),
    searchMedianKeystrokeMs: round(median(runs.map((r) => median(r.searchMs)))),
    sortMs: Object.fromEntries(SORT_COLUMNS.map((c) => [c, round(median(runs.map((r) => r.sortMs[c])))])),
    scrollP95Ms: round(median(runs.map((r) => r.scroll.p95Ms))),
    scrollMedianMs: round(median(runs.map((r) => r.scroll.medianMs))),
    scrollMaxMs: round(median(runs.map((r) => r.scroll.maxMs))),
    scrollOver33Pct: round(median(runs.map((r) => r.scroll.over33Pct))),
  }
}

const server = spawn('node_modules/.bin/vite', ['preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
try {
  for (let i = 0; ; i++) {
    try { if ((await fetch(BASE)).ok) break } catch { /* not up yet */ }
    if (i > 50) throw new Error('vite preview did not start')
    await new Promise((r) => setTimeout(r, 200))
  }
  const browser = await chromium.launch({ executablePath: CHROME })
  const results = { measuredAt: new Date().toISOString(), runs: RUNS, searchCounts: steps, env: { chromium: browser.version(), cpus: os.cpus().length, cpuModel: os.cpus()[0].model, node: process.version, headless: true, viewport: '1400x1000' }, scrollScript: SCROLL, pages: {} }
  for (const [name, route] of [['virtualized', '#/'], ['naive', '#/naive']].filter(([n]) => PAGES.includes(n))) {
    const runs = []
    for (let i = 0; i < RUNS; i++) { runs.push(await measureRun(browser, route)); console.error(`${name} run ${i + 1}/${RUNS} done`) }
    results.pages[name] = { runs, median: summarize(runs) }
    writeFileSync(OUT, JSON.stringify(results, null, 2) + '\n') // keep finished pages if a later one fails
  }
  await browser.close()
  writeFileSync(OUT, JSON.stringify(results, null, 2) + '\n')

  const v = results.pages.virtualized?.median ?? {}, n = results.pages.naive?.median ?? {}
  const line = (label, a, b) => console.log(`| ${label} | ${b ?? '-'} | ${a ?? '-'} |`)
  console.log(`Median of ${RUNS} runs. Chromium ${results.env.chromium}, ${results.env.cpus} CPUs.\n`)
  console.log('| Metric | Naive | Virtualized |\n|---|---|---|')
  line('Rows in the DOM (50,000 results)', v.rowsInDom, n.rowsInDom)
  line('DOM nodes', v.domNodes, n.domNodes)
  line('First render (ms)', v.firstRenderMs, n.firstRenderMs)
  line('Search, worst keystroke (ms)', v.searchWorstMs, n.searchWorstMs)
  for (const c of SORT_COLUMNS) line(`Sort ${c} (ms)`, v.sortMs?.[c], n.sortMs?.[c])
  line('Scroll frame, median (ms)', v.scrollMedianMs, n.scrollMedianMs)
  line('Scroll frame, p95 (ms)', v.scrollP95Ms, n.scrollP95Ms)
  line('Scroll frames over 33.3 ms (%)', v.scrollOver33Pct, n.scrollOver33Pct)
} finally {
  server.kill()
}
