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

## Session 1 — in progress (started 2026-12-01)

Spec: `docs/specs/0002-session-1-p0-bugs-and-vitest.md`. Done so far: git cleanup, T0 (vitest), hook.

- **Two sessions, one working tree.** VS Code (Opus) builds; terminal (Sonnet) does read-only
  recon and review. Both see the same files, so only one may edit at a time — worktrees fix
  this in Session 2.
- **Explore agent as a cheap recon pass.** The terminal session's Explore run hand-traced the
  parser and the example counts. Running the tests confirmed them: a hand trace is a hypothesis,
  a test is proof.
- **A hook only loads where the session started.** `.claude/settings.json` is read from the
  folder the session was launched in. This session was started in the parent `Grafceto/`, so the
  new hook never fired. Open sessions in `grafceto-app/` (the git root). `/hooks` reloads
  settings, but only for that session's own project folder.
- **Pipe-test a hook before trusting it.** Pipe fake hook input into the command and check the
  exit code: 2 plus a test failure on stderr when broken, 0 and silent when green. Don't rely on
  `$CLAUDE_PROJECT_DIR` — it is the launch folder, not the repo root. Derive the root from the
  edited file's own path with `git rev-parse`.
- **The auto-mode safety check blocks remote branch deletion** even after a "cleanup" request.
  Destructive remote actions stay a manual step.
- **Running the full gate early finds inherited debt.** Lint was already red on `main`
  (6 errors); added to the spec as T9 rather than ignored.
