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

## Review gates (before every commit/PR)

Run these project subagents (`.claude/agents/`) on the change before committing or opening a PR, and fix what they find:

- **`security-privacy`** — for any change to code, SQL migrations, auth, config/env, dependencies, or personal data. Fix every CRITICAL/HIGH finding before the PR; MEDIUM/LOW either fix or add to the Backlog in `PROJECT.md`.
- **`brand-guardian`** — for any user-facing change (screens, copy, emails, colors, icons, store/website text). Brand rules live in `docs/BRAND.md`; fix MUST items, consider SHOULD items.

Mention in the PR description that the gates ran and what they found. Docs-only changes can skip the gates.
