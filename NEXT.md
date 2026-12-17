# Next session: one task

**Decide the Title sort, then host the app**
The repository is published and CI passes on `main`. Two things are open:

1. Sorting by Title takes 335.2 ms against a 300 ms mark. Precompute the Polish order in a Web Worker, or leave it as a reported miss.
2. The README's live link says "not published yet". Host the built app somewhere static and add the link.

Done when: the Title sort is either under its mark in a rerun of `npm run measure` or documented as accepted, and the README has a working live link.

## End of every milestone
- Update README.md (results, limits) and docs/project-story.md (actions, results, every real error hit).
- Commit, add one line to LOG.md, set the next single task here.
