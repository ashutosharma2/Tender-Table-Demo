# ADR-003: How the screen's speed is measured, and what counts as a pass

- Status: Accepted. Pass marks fixed before any measurement was taken
- Date: 2026-12-17

## Scenario

The project claims a person can find the right tender among 50,000 without waiting on the screen. A claim like that needs numbers, and numbers chosen after seeing the results prove nothing. The pass marks below were written before the harness existed.

## Obstacle

1. "Fast" has no single meaning: first load, typing, sorting and scrolling each feel different, so each needs its own definition.
2. The deferred search value means a keystroke renders in two steps. Timing only the first step would flatter the app.
3. Headless Chromium in a container has no GPU, so absolute numbers are not a laptop's.
4. One run is noise. Every number is the median of 3 runs.

## Action

Both pages are measured: `/#/` (virtualized) and `/#/naive` (same columns, filters, sorting and charts, every row in the DOM). Only the table differs.

**Conditions.** Production build served by `vite preview`; headless Chromium from this container (version and CPU count are written into the results file); viewport 1400×1000; no CPU throttling; a fresh browser context per run, so nothing is cached; one page open at a time.

**What is timed.** Every interaction is timed from the moment the event is dispatched in the page until the screen shows the right result *and* two animation frames have passed, so paint is included.

| Metric | Definition | Pass mark |
|---|---|---|
| Rows in the DOM | `[data-row]` elements with 50,000 results | under 100 |
| DOM nodes | `document.querySelectorAll('*').length` after first render | recorded |
| First render | navigation start until the first table row is painted (includes downloading and unzipping the data) | recorded |
| Search | typing `d`, `dr`, `dro`, `drog`, `droga` one letter at a time; each step ends when the count shows the exact number the data gives for that prefix. The worst of the five is the figure | under 200 ms |
| Sort | first click on each of Title, Buyer, Value and Deadline, at 50,000 rows. The slowest column is the figure | under 300 ms |
| Scroll | a script scrolls 1,200 px every animation frame for 600 frames (about 20,000 rows) and records the gap between frames | 95th percentile frame time at most 20 ms, and at most 1% of frames over 33.3 ms |

Each figure is the median of 3 runs. The raw runs are kept in `measurements/results.json`. If a pass mark is missed, the README says so; the marks are not edited afterwards.

## Result

Run on 2026-12-17: headless Chromium 158 in a 4-CPU Xeon container with no GPU, median of 3 runs, raw runs in `measurements/results.json`. The pass marks above were not changed after seeing these numbers.

| Check | Mark | Virtualized | Naive | Verdict |
|---|---|---|---|---|
| Rows in the DOM (50,000 results) | under 100 | 30 | 50,000 | **Pass** |
| Search, worst of 5 keystrokes | under 200 ms | 247.1 ms | 11,531.5 ms | **Miss** |
| Sort Title | under 300 ms | 510.2 ms | 20,893.3 ms | **Miss** |
| Sort Buyer | under 300 ms | 415.0 ms | 28,833.9 ms | **Miss** |
| Sort Value | under 300 ms | 64.7 ms | 12,565.4 ms | Pass |
| Sort Deadline | under 300 ms | 126.7 ms | 10,933.3 ms | Pass |
| Scroll, 95th percentile frame | at most 20 ms | 16.8 ms | 316.7 ms | **Pass** |
| Scroll, frames over 33.3 ms | at most 1% | 0.3% | 100% | **Pass** |

Recorded only: DOM nodes 979 vs 400,529; first render 711 ms vs 10,089 ms; median search keystroke 89.8 ms virtualized.

Two marks are missed on the virtualized page: the first search keystroke (`d`, which still leaves 48,890 rows) and sorting the two text columns, which use the Polish collator. Virtualization fixed what it was meant to fix (the DOM and scrolling); the remaining time is spent in JavaScript, not in the DOM. The search keystrokes after the first were all under 130 ms. Why the first keystroke and the text sorts are slow has not been investigated yet, so no cause is claimed here.

### After the fixes (second run, same method and marks)

Profiling the misses showed two causes that were not the collator alone: TanStack Table rebuilt a row object for each of about 49,000 matching rows on every filter change, and sorting called `row.getValue` about 1.6 million times. The fixes were to build the rows once and to read each row's value once per sort (the commits "Build the table rows once and filter and sort on that list" and "Sort by values read once instead of per comparison"). All 28 sort views (7 columns, both directions, with and without a filter) came out identical to the original order. Raw runs for both rounds are in `measurements/results-before-fixes.json` and `measurements/results.json`.

| Check | Mark | Before | After | Verdict |
|---|---|---|---|---|
| Rows in the DOM | under 100 | 30 | 30 | Pass |
| Search, worst of 5 keystrokes | under 200 ms | 247.1 ms | 97.1 ms | **Pass** (was a miss) |
| Sort Title | under 300 ms | 510.2 ms | 335.2 ms | **Still a miss** |
| Sort Buyer | under 300 ms | 415.0 ms | 263.4 ms | **Pass** (was a miss) |
| Sort Value | under 300 ms | 64.7 ms | 45.5 ms | Pass |
| Sort Deadline | under 300 ms | 126.7 ms | 82.0 ms | Pass |
| Scroll p95 frame | at most 20 ms | 16.8 ms | 16.8 ms | Pass |
| Scroll frames over 33.3 ms | at most 1% | 0.3% | 0.5% | Pass |

Title is still over its mark, and noisy: its three runs were 352.8, 276.6 and 335.2 ms, so the median is over and one run was under. In Chromium the Polish collator alone needs about 180 ms to order 50,000 titles, so the remaining headroom is small. Ordering the titles ahead of time, off the main thread, would remove it, but that adds a Web Worker, which is outside the approved plan, so it has not been done.

The naive page shares the same row and sort code, so it improved too (worst search keystroke 11,531.5 ms to 4,801.5 ms; first render 10,088.7 ms to 9,653.7 ms), and it remains 10 to 29 seconds per sort. The "before" comparison for the README is therefore the first run (`results-before-fixes.json`), measured when both pages still used TanStack's own row and sort models, next to the final run.

### After the worker (third run, same method and marks)

Sorting by Title still missed after the two fixes, because the collator alone needs about 180 ms for 50,000 titles in Chromium. A Web Worker now ranks each text column once after load (`rankStrings`: collation runs once per distinct string), and `sortRows` compares the integer ranks when they are back. All 28 sort views came out identical to the original order. Raw runs: `measurements/results.json`. The previous round is kept as `measurements/results-after-fixes.json`.

| Check | Mark | Virtualized | Verdict |
|---|---|---|---|
| Rows in the DOM | under 100 | 30 | Pass |
| Search, worst of 5 keystrokes | under 200 ms | 101.2 ms | Pass |
| Sort Title | under 300 ms | 54.7 ms | **Pass** (was a miss) |
| Sort Buyer | under 300 ms | 48.6 ms | Pass |
| Sort Value | under 300 ms | 55.7 ms | Pass |
| Sort Deadline | under 300 ms | 50.3 ms | Pass |
| Scroll, 95th percentile frame | at most 20 ms | 16.8 ms | Pass |
| Scroll, frames over 33.3 ms | at most 1% | 2.2% | **Miss** |

The scroll mark was met in the earlier rounds (0.3% and 0.5%) and is missed here: the three runs were 2.2, 1, 3.2%. To tell whether the worker causes it, the version without the worker and the version with it were run alternately, 6 runs each on the same container (`measurements/ab-main-vs-worker.json`):

| Check (median of 6 interleaved runs) | Without the worker | With the worker |
|---|---|---|
| Sort Title | 278.0 ms | 55.7 ms |
| Scroll, frames over 33.3 ms | 0.7% | 0.6% |
| Worst search keystroke | 99.3 ms | 96.9 ms |
| First render | 716.5 ms | 782.0 ms |

On that comparison the worker does not change scrolling (0.7% against 0.6%), search or the other sorts. It does cost about 66 ms of first render. The container was also slower in the official run (the naive page's first render took 12.2 s against 9.7 s the round before), which fits the scroll swing being machine noise, but median-of-3 cannot show that, so the scroll mark is recorded as missed. The marks were not changed and the run was not repeated until it passed.

Two designs were tried first and rejected on measurement: handing the worker its input through TanStack's `row.getValue` (300,000 calls) added about 100 ms to first render, and deferring the hand-off to browser idle time moved that cost into the scroll test and raised dropped frames. Building the six plain column arrays directly costs about 25 ms of main-thread time.

### Settling the scroll mark (more runs)

The scroll mark was missed in the worker round (2.2%, median of 3). To see whether that was noise, the virtualized page was run 10 times (`measurements/results-virtualized-10-runs.json`, `MEASURE_RUNS=10`) and then the build before the worker and the build with it were run alternately, 9 runs each, in three rounds (`measurements/ab-before-worker-vs-worker.json`). The marks were not changed.

| Evidence | Frames over 33.3 ms |
|---|---|
| Worker build, 10 runs | median 1.35%, mean 1.8%, range 0.7 to 4.3%, 7 of 10 runs over 1% (**miss**) |
| Before the worker, 9 alternating runs | median 0.7%, mean 0.96%, 3 of 9 over 1% |
| With the worker, same 9 alternating runs | median 0.8%, mean 1.1%, 3 of 9 over 1% |

The 95th-percentile frame stayed at 16.8 ms in 8 of the 10 runs and was 33.3 ms in 2. Findings: the worker does not change scrolling (the alternating runs are indistinguishable); the share of dropped frames moves between roughly 0.3% and 4% across runs and across the day, and is near the 1% mark for every build tried; so a headless Chromium without a GPU cannot say whether this mark is met. The verdict stays **miss** for the 10-run median, and the open question is whether it is met on hardware with a GPU.

**The scroll mark is not resolvable in this container.** Every build tried sits near 1% here, including the one from before the worker, and the result moves between 0.3% and 4% from run to run, so the recorded miss is not evidence of a defect or regression in the app. The frames over 33.3 ms are a thin tail, not sustained jank (95th-percentile frame 16.8 ms in 8 of 10 runs), which is consistent with environment noise; its cause was not identified. For reading the evidence: the 3-run round above is the official, headline result, and `measurements/results-virtualized-10-runs.json` is the best statistical estimate of this metric (index: `measurements/README.md`). The question left open is whether the mark survives a clean environment, not whether the app passed.

The same comparison also showed the Title sort of the build before the worker at 302.6 ms (median of 9). That is 2.6 ms (0.9%) over its mark and inside the 269.1 to 324.7 ms spread of that build's own runs, on a build that is not the one shipped and that behaved the same as the worker build in the alternating runs. It is recorded as over the mark because the rule is the rule, and it is within noise, not a regression. With the worker the Title sort is 59.0 ms.

## Alternatives considered

- Lighthouse or DevTools traces by hand: slower to repeat and hard to review in a diff. A script anyone can rerun is stronger evidence.
- Timing only until the input event handler returns: misses the deferred render and the paint, so it would flatter both pages.
- Playwright's own timers around `page.click`: they include test-runner round trips, not just the app's work.
