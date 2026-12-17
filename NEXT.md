# Next session: one task

**Host the app and settle the scroll mark**
The repository is published and CI passes. Two things are open:

1. The final measurement run missed the scroll mark (2.2% of frames over 33.3 ms against 1%) after passing it earlier, and an alternating comparison suggests the worker is not the cause. Rerun `npm run measure` on a quiet machine, or add more runs, and report whatever it shows.
2. The README's live link says "not published yet". Host the built app somewhere static and add the link.

Done when: the scroll mark has a trustworthy result (more runs or a quieter machine), and the README has a working live link.

## End of every milestone
- Update README.md (results, limits) and docs/project-story.md (actions, results, every real error hit).
- Commit, add one line to LOG.md, set the next single task here.
