# Learning log

One entry per session. What was used, what it cost, what surprised me, when to reach for it again.
Written the same day the session ships.

## Session 0 — 2026-11-11 — adopt the handoff docs

**Used:** plan mode (for a docs-only change — overkill, but it showed the Explore agent verifying
claims against source), auto-memory, `git merge --no-ff`, `git push`.

**What surprised me**
- **CLAUDE.md can lie.** It had been rewritten to describe the *target* architecture (four tabs,
  error card, localStorage) that didn't exist. Every grep disproved it. Lesson: the architecture
  section must describe *now*; the plan section describes *next*. Never mix them.
- **An orphaned fix on a merged branch.** `c446491` (BFS infinite-loop crash fix) was pushed to
  `fix/renderer-build-and-visual-bugs` *after* PR #1 merged, so it never reached `main` for five
  months. Lesson: after a PR merges, delete the branch, or any later commit on it is invisible.
- **The git root is `grafceto-app/`, not the parent folder.** `git status` from `Grafceto/` fails.

**Cost:** low — mostly reads. Plan mode's Explore agent was the cheapest way to verify seven
claims without pulling four files into the main context.

**Reach for again:** "verify CLAUDE.md against the code" as the first step of any resumed project.

## Session 1 — _pending_

See `docs/specs/0002-session-1-p0-bugs-and-vitest.md` → "Learning track".
