# Next session: one task

**Settle the scroll mark**
The app is live at https://ashutosharma2.github.io/Tender-Table-Demo/ and CI passes. One measured mark is open: the final run had 2.2% of scroll frames over 33.3 ms against a 1% mark, after 0.3% and 0.5% in earlier runs, and an alternating comparison with and without the worker gave 0.7% and 0.6%.

Rerun `npm run measure` on a quiet machine, or raise the number of runs, and report whatever it shows. Do not change the mark.

Done when: the scroll mark has a result from enough runs to trust, written into the README and ADR-003.

## End of every milestone
- Update README.md (results, limits) and docs/project-story.md (actions, results, every real error hit).
- Commit, add one line to LOG.md, set the next single task here.
