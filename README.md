# Tender table demo

[![checks](https://github.com/ashutosharma2/Tender-Table-Demo/actions/workflows/checks.yml/badge.svg)](https://github.com/ashutosharma2/Tender-Table-Demo/actions/workflows/checks.yml)

**Can a person find the right tender among 50,000 without waiting on the screen?**

Public tender lists are huge, and a small supplier needs only a small part of one. This is a single-page app that lists 50,000 real Polish public procurement notices and keeps the screen fast: search by title or buyer, filter by region, procurement type and value, sort any column, and see the matching tenders charted by deadline month. Everything runs in the browser.

![The app with 50,000 tenders loaded](docs/screenshot.png)

**Live:** https://ashutosharma2.github.io/Tender-Table-Demo/ (GitHub Pages, redeployed on every push to `main`). The performance figures below were measured locally against the production build, not on the live site.

## Results

Targets were fixed in [ADR-003](docs/adr/003-measurement-method.md) before any measurement. Every figure is the median of 3 runs in headless Chromium 158 on a 4-CPU container with no GPU, from the final run ([`measurements/results.json`](measurements/results.json)). The naive page is the same app with every row in the DOM at `/#/naive`: same columns, filters, sorting and charts, so only the table differs.

| Check | Mark | Naive | Virtualized | Verdict |
|---|---|---|---|---|
| Rows in the DOM at 50,000 results | under 100 | 50,000 | 30 | Pass |
| Search, worst of 5 keystrokes | under 200 ms | 5,844.3 ms | 101.2 ms | Pass |
| Sort Title | under 300 ms | 19,773.4 ms | 54.7 ms | Pass |
| Sort Buyer | under 300 ms | 34,137.2 ms | 48.6 ms | Pass |
| Sort Value | under 300 ms | 18,911.8 ms | 55.7 ms | Pass |
| Sort Deadline | under 300 ms | 12,732.4 ms | 50.3 ms | Pass |
| Scroll, 95th percentile frame | at most 20 ms | 416.6 ms | 16.8 ms | Pass |
| Scroll, frames over 33.3 ms | at most 1% | 100% | 2.2% | **Miss** |

Also recorded: DOM nodes 400,533 naive vs 983 virtualized; first render 12,163.9 ms vs 862.4 ms; median search keystroke 65.3 ms virtualized.

**One target is missed, and I could not settle it here.** In this run 2.2% of scroll frames took over 33.3 ms against a 1% mark (the three runs were 2.2, 1, 3.2%). The 95th-percentile frame is still 16.8 ms, so these are occasional single dropped frames. I then reran it with more runs ([`results-virtualized-10-runs.json`](measurements/results-virtualized-10-runs.json)): the median over 10 runs was **1.35%** (range 0.7 to 4.3%, 7 of 10 runs over 1%), also a miss. Two interleaved comparisons on the same machine show the worker is not the cause: 0.7% before the worker against 0.6% with it (6 runs each), and 0.7% against 0.8% (9 runs each, [`ab-before-worker-vs-worker.json`](measurements/ab-before-worker-vs-worker.json); 3 of 9 runs over 1% for both). The share of dropped frames in this container swings between about 0.3% and 4% from run to run and from hour to hour, and sits around the mark for every build I tried, so **this mark is not resolvable in this container**. The recorded miss is not by itself evidence of a defect or a regression in the app: the build from before the worker sits at the same level. The frames over 33.3 ms are a thin tail, not sustained jank (the 95th-percentile frame was 16.8 ms in 8 of the 10 runs); that is consistent with environment noise, though I did not identify its cause. Where each number comes from: the 3-run table above is the official, headline result; [`results-virtualized-10-runs.json`](measurements/results-virtualized-10-runs.json) is the best statistical estimate of the scroll metric; see [`measurements/README.md`](measurements/README.md) for every file. The question that remains open is whether the mark survives a clean environment, which needs a machine with a GPU. The mark was not changed.

### What changed along the way

The first run missed three marks on the virtualized page. Profiling showed TanStack Table rebuilding a row object for each of about 49,000 matching rows on every filter change, and sorting calling `row.getValue` about 1.6 million times. Two fixes (build the rows once; read each row's value once per sort) cleared search and the Buyer sort. Sorting by Title then still took 335.2 ms, because the Polish collator alone needs about 180 ms to order 50,000 titles. A Web Worker now ranks the text columns once after load, so a sort compares integers. All 28 sort views (7 columns, both directions, with and without a filter) are identical to the original order. Raw runs: [`results-before-fixes.json`](measurements/results-before-fixes.json), [`results-after-fixes.json`](measurements/results-after-fixes.json), [`results.json`](measurements/results.json).

| Check | First run | After the two fixes | With the worker |
|---|---|---|---|
| Search, worst keystroke | 247.1 ms | 97.1 ms | 101.2 ms |
| Sort Title | 510.2 ms | 335.2 ms | 54.7 ms |
| Sort Buyer | 415.0 ms | 263.4 ms | 48.6 ms |
| Sort Value | 64.7 ms | 45.5 ms | 55.7 ms |
| Sort Deadline | 126.7 ms | 82.0 ms | 50.3 ms |
| Scroll, frames over 33.3 ms | 0.3% | 0.5% | 2.2% |
| First render | 711.0 ms | 683.7 ms | 862.4 ms |

The three columns come from separate runs minutes or hours apart on a machine whose speed varies, so small differences between them (the scroll row, the first-render row) are not reliable. To compare the worker fairly I ran the version without it and the version with it alternately, 6 runs each ([`ab-main-vs-worker.json`](measurements/ab-main-vs-worker.json)):

| Check (median of 6 interleaved runs) | Without the worker | With the worker |
|---|---|---|
| Sort Title | 278.0 ms | 55.7 ms |
| Scroll, frames over 33.3 ms | 0.7% | 0.6% |
| Worst search keystroke | 99.3 ms | 96.9 ms |
| First render | 716.5 ms | 782.0 ms |

The worker takes the Title sort from 278.0 ms to 55.7 ms and costs about 66 ms of first render (building and sending the column arrays). Without the worker, Title sorted in 278.0 ms in this comparison, just under its mark, which suggests the earlier 335.2 ms miss was a borderline case; with the worker it has a wide margin. (A second alternating comparison put the build from before the worker at a 302.6 ms median, 2.6 ms over the mark and inside the 269 to 325 ms spread of its own runs. That build is not the one shipped, and the figure is within noise rather than a regression; it is recorded as over the mark because the rule is the rule.)

The naive page shares the same row and sort code, so it got faster too, and it is still far off: every sort there takes 13 to 34 seconds.

## How it works

- **Virtualization.** TanStack Table holds the rows; `@tanstack/react-virtual` puts only the rows near the viewport in the DOM, at a fixed 36 px height. See `src/table/VirtualTable.tsx`.
- **Sorting off the main thread.** After load, a Web Worker (`src/table/rankWorker.ts`) turns each text column into integer ranks using the Polish collator, once. `sortRows` compares those integers when they are ready and the collator directly when they are not (a sort in the first moments after load), with the same order either way.
- **Rows built once.** `src/table/useTenderRows.ts` gives the table all 50,000 tenders as one stable array. Filtering and sorting work on lists of its rows.
- **Search** matches when every word is in the title or buyer, ignoring case and Polish capitals, using an index built once. The input updates at once and the table follows `useDeferredValue`.
- **Charts.** The filtered rows are aggregated once per result set into about two dozen monthly points, so Recharts never sees 50,000 rows.
- **Open as of a date.** Every deadline is in the past, so this control keeps tenders published on or before a date with a deadline on or after it. It is off at the start.

## The data

[`public/tenders.json.gz`](public/tenders.json.gz) is built by [`scripts/make_slice.py`](scripts/make_slice.py) from the Polish Public Tenders Dataset and is byte-identical on every run. Details in [`data/README.md`](data/README.md).

- Real Polish procurement notices from 2024. **Titles and buyers are in Polish.**
- 127,913 contract notices pass the filters (deduplicated, PLN, with a title and a deadline); 50,000 are taken evenly by publication date. The 2024 file has 669,983 rows, not 1.4 million.
- **Deadlines are all in the past** (up to 2025-12-15), so this is a snapshot, not "closing this week".
- **Only 9.0% of rows (4,510) have an estimated value.** The rest show a dash and drop out of value filters and value sorting.
- **The procurement type is derived** from the first CPV division (45 = Works, 03-44 and 48 = Supplies, everything else = Services), because `order_type` is empty in the 2024 file.

## Limits

- 50,000 rows in one browser. Nothing here says what happens beyond that.
- Numbers come from headless Chromium in a container with no GPU, not a laptop. The ratios are the evidence, not the absolute times.
- A sort in the first moments after load, before the worker has ranked the columns, takes the slower collator path (about 280 ms for Title).
- The worker adds about 66 ms to first render.
- The scroll mark (at most 1% of frames over 33.3 ms) is missed in the final run and in a 10-run rerun, and no build I tried clears it reliably in this container (see Results).
- The JavaScript bundle is 739.1 kB (214.4 kB gzipped), nearly all Recharts, and not split.
- Fixed row height; long titles are cut off with an ellipsis (hover shows the full title).
- Routes use the URL hash (`/#/naive`), not paths.
- The expected-count check in the search test mirrors the app's search rule, so it would not catch a shared misreading of that rule.
- No pagination, server, sign-in, saved views, exports, mobile layout or accessibility audit, by design.

## Run it

```bash
npm ci
npm run dev            # development server
npm run build && npx vite preview   # production build
npm test               # 32 unit tests
npm run lint
npm run e2e            # 4 Playwright tests, against the production build
npm run measure        # both pages, 3 runs each, about 16 minutes; writes measurements/results.json
pip install duckdb && python3 -I scripts/make_slice.py   # rebuild the data slice
```

Pushes to `main` deploy to GitHub Pages through `.github/workflows/pages.yml`; a local build for that site uses `BASE_PATH=/Tender-Table-Demo/ npm run build`.

`npm run e2e` needs Chromium: `npx playwright install chromium`, or point `CHROMIUM_PATH` at an installed one.

## Credits

Data: [Polish Public Tenders Dataset (BZP + TED)](https://github.com/atlasprzetargow/polish-tenders-dataset) by [Atlas Przetargów](https://atlasprzetargow.pl), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Also credited in the app footer.

The story of how this was built, including every error hit, is in [docs/project-story.md](docs/project-story.md).
