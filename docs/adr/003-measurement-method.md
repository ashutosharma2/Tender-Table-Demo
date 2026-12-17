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

Filled in after the run. See `measurements/results.json` and the README.

## Alternatives considered

- Lighthouse or DevTools traces by hand: slower to repeat and hard to review in a diff. A script anyone can rerun is stronger evidence.
- Timing only until the input event handler returns: misses the deferred render and the paint, so it would flatter both pages.
- Playwright's own timers around `page.click`: they include test-runner round trips, not just the app's work.
