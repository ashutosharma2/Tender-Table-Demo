# Tender table demo

[![checks](https://github.com/ashutosharma2/Tender-Table-Demo/actions/workflows/checks.yml/badge.svg)](https://github.com/ashutosharma2/Tender-Table-Demo/actions/workflows/checks.yml)

**Can a person find the right tender among 50,000 without waiting on the screen?**

Public tender lists are huge, and a small supplier needs only a small part of one. This is a single-page app that lists 50,000 real Polish public procurement notices and keeps the screen fast: search by title or buyer, filter by region, procurement type and value, sort any column, and see the matching tenders charted by deadline month. Everything runs in the browser.

![The app with 50,000 tenders loaded](docs/screenshot.png)

**Live link:** not published yet. No hosting is set up, so run it locally (see below).

## Results

Targets were fixed in [ADR-003](docs/adr/003-measurement-method.md) before any measurement. Every figure is the median of 3 runs in headless Chromium 158 on a 4-CPU container with no GPU, from the final run ([`measurements/results.json`](measurements/results.json)). The naive page is the same app with every row in the DOM at `/#/naive`: same columns, filters, sorting and charts, so only the table differs.

| Check | Mark | Naive | Virtualized | Verdict |
|---|---|---|---|---|
| Rows in the DOM at 50,000 results | under 100 | 50,000 | 30 | Pass |
| Search, worst of 5 keystrokes | under 200 ms | 4,801.5 ms | 97.1 ms | Pass |
| Sort Title | under 300 ms | 15,597.2 ms | 335.2 ms | **Miss** |
| Sort Buyer | under 300 ms | 26,641.6 ms | 263.4 ms | Pass |
| Sort Value | under 300 ms | 17,002.3 ms | 45.5 ms | Pass |
| Sort Deadline | under 300 ms | 10,289.1 ms | 82.0 ms | Pass |
| Scroll, 95th percentile frame | at most 20 ms | 300.0 ms | 16.8 ms | Pass |
| Scroll, frames over 33.3 ms | at most 1% | 100% | 0.5% | Pass |

Also recorded: DOM nodes 400,529 naive vs 979 virtualized; first render 9,653.7 ms vs 683.7 ms; median search keystroke 66.5 ms virtualized.

**One target is missed.** Sorting by Title takes 335.2 ms against a 300 ms mark (its three runs were 352.8, 276.6, 335.2 ms). In Chromium the Polish collator alone needs about 180 ms to order 50,000 titles. Precomputing the order in a Web Worker would remove it; that is not built.

### What the fixes changed

The first run missed three marks on the virtualized page. Profiling showed TanStack Table rebuilding a row object for each of about 49,000 matching rows on every filter change, and sorting calling `row.getValue` about 1.6 million times. The fixes were to build the rows once and to read each row's value once per sort. Sort order is unchanged: 28 sort views came out identical before and after. The first run is kept in [`measurements/results-before-fixes.json`](measurements/results-before-fixes.json).

| Check | Mark | First run | After the fixes | Verdict now |
|---|---|---|---|---|
| Search, worst keystroke | under 200 ms | 247.1 ms | 97.1 ms | Pass |
| Sort Title | under 300 ms | 510.2 ms | 335.2 ms | **Miss** |
| Sort Buyer | under 300 ms | 415.0 ms | 263.4 ms | Pass |
| Sort Value | under 300 ms | 64.7 ms | 45.5 ms | Pass |
| Sort Deadline | under 300 ms | 126.7 ms | 82.0 ms | Pass |

The naive page shares the same row and sort code, so it got faster too, and it is still far off: every sort there takes 10 to 27 seconds.

## How it works

- **Virtualization.** TanStack Table holds the rows; `@tanstack/react-virtual` puts only the rows near the viewport in the DOM, at a fixed 36 px height. See `src/table/VirtualTable.tsx`.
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
- Sorting by Title misses its target (above).
- The JavaScript bundle is 737.7 kB (213.8 kB gzipped), nearly all Recharts, and not split.
- Fixed row height; long titles are cut off with an ellipsis (hover shows the full title).
- Routes use the URL hash (`/#/naive`), not paths.
- The expected-count check in the search test mirrors the app's search rule, so it would not catch a shared misreading of that rule.
- No pagination, server, sign-in, saved views, exports, mobile layout or accessibility audit, by design.

## Run it

```bash
npm ci
npm run dev            # development server
npm run build && npx vite preview   # production build
npm test               # 27 unit tests
npm run lint
npm run e2e            # 4 Playwright tests, against the production build
npm run measure        # both pages, 3 runs each, about 16 minutes; writes measurements/results.json
pip install duckdb && python3 -I scripts/make_slice.py   # rebuild the data slice
```

`npm run e2e` needs Chromium: `npx playwright install chromium`, or point `CHROMIUM_PATH` at an installed one.

## Credits

Data: [Polish Public Tenders Dataset (BZP + TED)](https://github.com/atlasprzetargow/polish-tenders-dataset) by [Atlas Przetargów](https://atlasprzetargow.pl), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Also credited in the app footer.

The story of how this was built, including every error hit, is in [docs/project-story.md](docs/project-story.md).
