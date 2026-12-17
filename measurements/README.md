# Measurements

Everything here comes from `scripts/measure.mjs`, run as described in [ADR-003](../docs/adr/003-measurement-method.md). All runs used headless Chromium in a CPU-only container (4 CPUs, no GPU); each file records the environment. The pass marks were fixed before any run and never changed.

| File | What it is | How to read it |
|---|---|---|
| `results.json` | Final official run: virtualized and naive pages, 3 runs each | The headline result. Quoted in the README table |
| `results-before-fixes.json` | The first official run, before any performance fix | History: the "before" |
| `results-after-fixes.json` | The official run after the two fixes (rows built once, values read once per sort), before the worker | History |
| `results-virtualized-10-runs.json` | Virtualized page only, 10 runs, with the worker | **The best statistical estimate of the scroll metric** (median 1.35% of frames over 33.3 ms). Not the headline: the 3-run round above is |
| `ab-main-vs-worker.json` | Alternating runs, build without and with the worker, 6 each | Same-time comparison; shows the worker does not change scrolling |
| `ab-before-worker-vs-worker.json` | Alternating runs, build from before the worker and the one with it, 9 each | Same-time comparison; shows the same, and that the scroll metric sits near the mark for both |

Reading the scroll metric: it is not resolvable in the container (it moves between 0.3% and 4% from run to run for every build), so a miss here is not evidence of a defect. The open question is whether the mark survives a clean environment; see `NEXT.md` for how to run it on a machine with a GPU.
