# CLAUDE.md

Read `PROJECT.md` first — it is the source of truth for product and technical decisions.

## Keep PROJECT.md current

Update `PROJECT.md` **in the same PR** as the code whenever a change:

- makes or changes a product/technical decision
- completes a milestone (check it off under "What's Been Built")
- resolves an open question (check it off under "Open Questions", note the answer)
- changes setup: new services, env vars, packages, or folder structure
- defers work or finishes deferred work (add/check off items in "Backlog")

Routine work (bug fixes, styling, refactors) does not need an update. Never put secrets (secret/service-role keys, passwords) in `PROJECT.md`.
