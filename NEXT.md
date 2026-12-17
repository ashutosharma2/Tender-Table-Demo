# Next session: one task

**Measure the scroll mark on a machine with a GPU**
The app is live at https://ashutosharma2.github.io/Tender-Table-Demo/ and CI passes. One mark has no trustworthy answer: the share of scroll frames over 33.3 ms (mark: at most 1%) was 2.2% in the final run and 1.35% over 10 runs, while alternating runs show the worker build and the build before it behave the same (0.8% and 0.7%). The headless, GPU-less Chromium in the work container swings between about 0.3% and 4%.

Run `MEASURE_RUNS=10 MEASURE_PAGES=virtualized npm run measure` on a laptop with a GPU (headless or headed Chromium), then write the result into the README and ADR-003 whichever side of the mark it lands on. Do not change the mark.

Done when: the scroll mark has a result from a machine with a GPU in the README and ADR-003.

## End of every milestone
- Update README.md (results, limits) and docs/project-story.md (actions, results, every real error hit).
- Commit, add one line to LOG.md, set the next single task here.
