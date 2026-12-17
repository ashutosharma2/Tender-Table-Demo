# Tender table demo: the project story (SOART)

Scenario, Obstacle, Action, Result, Troubleshooting. How this was planned and built, the decisions behind it, and what went wrong. Measurements are in [ADR-003](adr/003-measurement-method.md) and [`measurements/`](../measurements/).

**Status:** the app, tests and measurements are built, the repository is published and CI passes on `main`. The app is live on GitHub Pages.

---

## S: Scenario

**Can a person find the right tender among 50,000 without waiting on the screen?**

A small supplier checks public tenders each morning for ones closing soon, in their region and worth the right amount. A slow, clumsy list screen costs time, and a missed deadline is a lost sale. The reader of this project is a hiring team judging whether I can keep a data-heavy screen fast, so every line has to be explainable. The scope is deliberately small: browser only, no backend, no sign-in.

## O: Obstacles

1. A data-heavy table can slow down in four separate ways (first load, typing, sorting, scrolling), and "fast" needs a number for each.
2. Real data is messier than its documentation. The dataset's schema promised procurement types, but the 2024 file has none.
3. Numbers chosen after seeing results prove nothing.
4. The headless browser here has no GPU, so absolute times are not a laptop's.

## A: Actions

- Took 50,000 real notices from the Polish Public Tenders Dataset with a script that is byte-identical on every run.
- Built the table with TanStack Table and `@tanstack/react-virtual` at a fixed row height, and charted aggregated monthly points (about two dozen), never 50,000 rows.
- Built a second page, `/#/naive`, with identical features and every row in the DOM, as the "before".
- Wrote the measurement method and pass marks (ADR-003) and committed them before the harness existed.
- Measured both pages three times each, profiled the misses, and fixed them one at a time.
- Added four Playwright tests whose expected answers come from the data file, not from the app.

## R: Results

On the virtualized page, with 50,000 results: 30 rows in the DOM against 50,000, scroll frames at a 16.8 ms 95th percentile against 300 ms, first render 683.7 ms against 9,653.7 ms. Search (101.2 ms) and all four sorts pass, the slowest at 55.7 ms. **One mark is missed: scroll frames over 33.3 ms were 2.2% in the final run and 1.35% over a 10-run rerun, against a 1% mark.** Alternating runs show the worker is not the cause, but this container cannot say whether any build meets the mark. Full tables are in the [README](../README.md).

## T: Troubleshooting

| Problem | Cause | Fix | Lesson |
|---|---|---|---|
| The memo's procurement-type filter had no data | `order_type` is empty for every row in the 2024 file | Derived the type from the first CPV division and labelled it as derived | Check which fields a dataset fills before promising a filter on them |
| Value filter and sort cover few rows | Only 9.0% of contract notices have an estimated value | Kept an even sample, showed dashes, and stated it in the README and footer | A sample that matches the data is more honest than one tuned for the demo |
| Province codes did not match the schema doc | The file uses TERYT codes (PL02 to PL32), not NUTS-2 | Mapped them, after checking each code's most common city is its capital | Verify a mapping against the data, not only the docs |
| The naive page could not be timed on search or sort | It had no search or sort | Gave both pages one explorer, so only the table differs | A fair comparison changes one thing |
| First measurements missed three marks | TanStack rebuilt about 49,000 row objects per keystroke; sorting called `row.getValue` about 1.6 million times | Built rows once; read each value once per sort | Profile first: the filter I suspected took 4 ms |
| A full measurement run aborted after about 10 minutes | A naive sort passed the harness's 30 s safety cap | Raised it to 120 s and saved finished pages as the run goes | A safety limit must exceed the slowest thing it guards |
| A browser check ran against a stale build | The build had failed on a typing error and the old files were still being served | Fixed the types and reran | Read the build result before trusting what the browser shows |
| Sorting by Title still missed after the two fixes | The Polish collator alone needs about 180 ms for 50,000 titles in Chromium | A Web Worker ranks the text columns once after load, so a sort compares integers: 335.2 ms to 54.7 ms | A cost that cannot be made smaller can be moved off the main thread |
| The first worker version slowed first render | It read 300,000 values through `row.getValue` to build the worker's input (about 100 ms) | Build the six column arrays from the tenders directly (about 25 ms), with a test that they match the table's accessors | Measure the hand-off, not only the work it enables |
| Deferring the hand-off to idle time raised dropped frames | The idle callback ran inside the scroll test | Dropped it; start the worker right away | A fix that moves cost around can hide it from one metric and charge it to another |
| Scroll frames over 33.3 ms missed in the final run (2.2%) after passing earlier | The share of dropped frames swings between about 0.3% and 4% in this container. Runs of the build before the worker and the one with it, alternating, gave 0.7% and 0.8% (9 runs each); a 10-run rerun of the worker build gave a median of 1.35% | Reported as a miss, with the 10-run and alternating evidence; the mark was not changed | More runs show how noisy a metric is, not always which side of a mark it is on; a better machine is the fix |
| The first Pages deploy failed with a 404 | The workflow ran before GitHub Pages was active for the repository, so the deployment could not be created | Re-ran only the failed deploy job once Pages was enabled; it succeeded | A deploy workflow needs the platform setting turned on first; push the workflow to a branch, not `main`, until it is |
| The live site could not be opened from the work environment | The environment's network allowlist did not include the Pages host | The host was allowed on an approval card, after which the live page was loaded and checked in a browser | Check the real deployment, not only the green workflow |
| The first push was refused with a 403 | Push access to the new repository was not set up | The repository owner fixed access; the push then worked and the first CI run passed (lint, 27 unit tests, build, 4 Playwright tests) | Know early whether the work can leave the container |
