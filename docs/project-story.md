# Tender table demo: the project story (SOART)

Scenario, Obstacle, Action, Result, Troubleshooting. How this was planned and built, the decisions behind it, and what went wrong. Measurements are in [ADR-003](adr/003-measurement-method.md) and [`measurements/`](../measurements/).

**Status:** the app, tests and measurements are built, the repository is published and CI passes on `main`. The app is not hosted anywhere yet.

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

On the virtualized page, with 50,000 results: 30 rows in the DOM against 50,000, scroll frames at a 16.8 ms 95th percentile against 300 ms, first render 683.7 ms against 9,653.7 ms. Search (97.1 ms) and four of five sort checks pass. **Sorting by Title takes 335.2 ms against a 300 ms mark and still misses.** Full tables are in the [README](../README.md).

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
| Sorting by Title still misses | The Polish collator alone needs about 180 ms for 50,000 titles in Chromium | Not fixed. A Web Worker would help but was outside the plan | Report a missed target; do not move it |
| The first push was refused with a 403 | Push access to the new repository was not set up | The repository owner fixed access; the push then worked and the first CI run passed (lint, 27 unit tests, build, 4 Playwright tests) | Know early whether the work can leave the container |
