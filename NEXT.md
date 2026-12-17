# Next session: one task

**Does the scroll mark survive a clean environment?**
The app is live at https://ashutosharma2.github.io/Tender-Table-Demo/ and CI passes. One mark has no trustworthy answer from the container: the share of scroll frames over 33.3 ms (mark: at most 1%). It was 2.2% in the official 3-run round (the headline result) and 1.35% over 10 runs (the best statistical estimate, `measurements/results-virtualized-10-runs.json`), while alternating runs show the build before the worker and the one with it behave the same (0.7% and 0.8%). The CPU-only container swings between about 0.3% and 4% for every build, so its miss is not evidence of a defect. See `measurements/README.md` for every file.

Run `MEASURE_RUNS=10 MEASURE_PAGES=virtualized npm run measure` on a laptop with a GPU, and write the answer into the README and ADR-003 whichever side of the mark it lands on.

How to record and read it:
- Record the CPU model and core count (the harness writes them), the **GPU**, the OS, whether Chromium ran headless or headed, the Chromium version and the number of runs (10).
- A laptop result is a different environment and is **not directly comparable** to the container's numbers. Do not compare 1.35% with the laptop figure as if the machine were the same; report it as a separate measurement.
- Frame it as "does this mark survive a clean environment", not "did we pass". If it lands well under 1% (for example 0.4%), the mark is meaningful and the container was the problem. If it lands around 1.3% again, whether the mark itself needs revisiting is a separate decision, outside this project's results. Do not change the mark here.

Done when: the laptop result, with the environment recorded as above, is in the README and ADR-003.

## End of every milestone
- Update README.md (results, limits) and docs/project-story.md (actions, results, every real error hit).
- Commit, add one line to LOG.md, set the next single task here.
