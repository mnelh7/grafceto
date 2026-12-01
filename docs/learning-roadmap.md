# Grafceto — agentic learning roadmap

This project has two goals that run in parallel:

1. **Ship Grafceto** to the design in `design_handoff_grafceto/` (artboards A, C, D, E).
2. **Learn Claude Code properly** — one new feature family per milestone, in VS Code and in
   the terminal CLI side by side, so that by the end every major primitive has been used for
   real work at least once.

Everything below is organised so that goal 2 never slows goal 1 down: each milestone's
"learning track" is the *cheapest correct way* to do that milestone's work, not an add-on.

---

## 1. The four handoff docs and what each one is for

They overlap on purpose. Use each for its job and don't re-derive one from another:

| Doc | Answers | Use it when |
|---|---|---|
| `design_handoff_grafceto/README.md` | **What** the product is: screens, interactions, state shape, tokens | Writing a spec, checking "is this in scope?", resolving a design question |
| `design_handoff_grafceto/CHECKLIST.md` | **Definition of done**, per milestone M1–M10, with verify lines | The final gate for each milestone; the deploy checklist for M10 |
| `design_handoff_grafceto/PROOFCHECK.md` | **How to get there from *this* codebase**: Sessions 0–4, bugs first, restyle second | Deciding what to do next. This is the operative plan |
| `design_handoff_grafceto/PROMPTS.md` | From-scratch prompts per milestone, **each with a verification gate** | Lifting the verify paragraph into a spec's acceptance section; a reference if a piece has to be rebuilt |

Hierarchy when they disagree: **mockups > README > CHECKLIST > PROOFCHECK > PROMPTS**.
CLAUDE.md summarises the rules; it is memory, not the source of truth.

How PROOFCHECK sessions map onto CHECKLIST milestones (so the boxes can be ticked honestly):

| PROOFCHECK session | CHECKLIST milestones it completes |
|---|---|
| 0 — adopt docs *(done 2026-11-11)* | — |
| 1 — P0 bugs + vitest | M2 (tests, error cases), parts of M8 (export correctness) |
| 2 — restyle to tokens | M1, M4 (header/shell), the styling half of M5/M6 |
| 3 — missing surfaces | M5 (status bar, error rows), M6 (error card, help card), M7 (four tabs) |
| 4 — persistence, a11y, deploy | M8 (persistence), M9, M10 |

---

## 2. Roles → Claude Code primitives

The intuitive plan was five persistent agents (orchestrator, builder, reviewer, docs+git,
deployer). Claude Code's model is different: **subagents are task-scoped workers that start
cold and return a report** — they aren't coworkers with memory. So each role maps to the
primitive that does it best and cheapest:

| Role | Primitive | Why |
|---|---|---|
| Orchestrator | **The main session** (plan mode + specs + delegation) | It already holds the context. An orchestrator *agent* would re-read everything and add a hop |
| Builder | Main session for sequential work; **`general-purpose` subagents in worktrees** for parallelisable work | Isolation is only worth paying for when tasks are independent (e.g. restyling four files) |
| Reviewer | **`grafcet-reviewer` subagent** + built-in `/code-review`, `/security-review` | Fresh eyes with *no* shared context is the point. The one role that genuinely wants a subagent |
| Docs + git | **Slash commands + hooks** (`/ship`, a `Stop` hook that runs the build, a `PostToolUse` hook that runs tests) | Deterministic procedures don't need an LLM; a hook is free and can't forget |
| Deployer | **Vercel plugin** (`vercel:deploy`, `vercel:status`, its `deployment-expert` agent) + a scheduled/`/loop` check | Already exists; learn to use and extend a plugin instead of rebuilding it. Needs `/mcp` auth once |

The token-budget principle behind all of this: **context is the cost.** Every spawn re-derives
context, so hand a subagent a tight spec (see §4) and never ask it to "look around."

---

## 3. Curriculum — one feature family per session

### Session 1 — P0 bugs + vitest  →  *specs, plan mode, Explore/Plan agents, first hook*
Work: `docs/specs/0002-session-1-p0-bugs-and-vitest.md`.
Learn:
- Drive each task from the spec in **plan mode** (Shift+Tab); approve, build, commit, tick.
- Use the **`Explore` agent** for recon ("where does the parser emit `line: 0`?") instead of
  reading files into the main context.
- Add the first **hook**: `PostToolUse` on `Edit|Write` → `npx vitest run --reporter=dot`.
  Watch it fail a task for you once; that's the lesson.
- Run **`fewer-permission-prompts`** so `npm`, `npx vitest`, `git status/diff/log` stop asking.
- Terminal track: open the CLI in the same repo and run `grafcet-reviewer` there against the
  VS Code session's diff. Note what it catches that you didn't.

### Session 2 — restyle to the design system  →  *worktrees, parallel subagents, cross-session messaging*
Work: port `styles.css` tokens (already in `src/index.css`), sweep `App.tsx`, `EditorPanel.tsx`,
`PreviewCanvas.tsx`, `GrafcetRenderer.tsx` to `var(--…)`, brand lockup, 29px buttons,
toolbar top-right, light + ink editor themes. Gate: `grep -rn "slate-\|blue-" src/` returns nothing.
Learn:
- Split the sweep by file and run **two subagents with `isolation: "worktree"`** while the
  **terminal CLI session works a third worktree** (`git worktree add`). Merge all three.
  You will hit a merge conflict in `index.css`; resolving it is part of the lesson.
- **`ListAgents` / `SendMessage`** between the VS Code session and the terminal session to
  coordinate who owns which file.
- Write the spec so that each agent's brief fits on one screen (§4) — this is where the
  "minimal tokens" discipline either works or doesn't.

### Session 3 — missing surfaces  →  *custom agents, skills, browser verification*
Work: error card (artboard C), clickable error rows, Syntax tab, Examples gallery with live
thumbnails, Config rebuild (`{edTheme, edSize, slabels, tlabels, conds, exportBg}`), help card,
"Copied ✓", Ctrl/Cmd+S. Also add the `gf-slabel`/`gf-tlabel`/`gf-cond` classes to the renderer.
Learn:
- **Rebuild `grafcet-reviewer` deliberately**: choose `model`, `tools`, add the design rules
  (tokens-only, no slate/blue, button geometry) to its checklist. Compare a review from the
  old and new definitions on the same diff.
- Write a **skill** (`.claude/skills/design-compliance/SKILL.md`) with a script that greps for
  banned classes and checks button height/radius in CSS. Skills can be invoked by Claude on its
  own; commands can't — that's the difference you're learning.
- Verify visually with the **`run` skill** (dev server + screenshot) against artboards A and C.
- Terminal track: `claude -p "…"` headless runs for the compliance check, piped into a file.

### Session 4 — persistence, a11y, deploy  →  *hooks that enforce, plugins, automation, ultra review*
Work: localStorage autosave/restore + "Saved" hint, aria/keyboard pass, edge-case hardening,
pixel pass against D, Vercel deploy, CHECKLIST "Definition of done" on the production URL.
Learn:
- **Enforcing hooks**: `PreToolUse` that blocks an `Edit` reintroducing `slate-`/`blue-`;
  `Stop` hook that runs `npm run build` and reports.
- **Vercel plugin**: `vercel:deploy` for preview, then `prod`; `vercel:status`; its
  `deployment-expert` agent when something breaks.
- **`/loop`** (or the `schedule` skill) to poll the deployment and run the production
  checklist; **`/code-review ultra`** as the last gate before promoting to production.
- **Artifact**: a one-page status dashboard reading the spec files, so progress is visible
  without opening the repo.

### Sprinkled in, when they fit
`/init` to regenerate and diff CLAUDE.md after Session 3 · statusline + keybindings · auto-memory
(already running; check `MEMORY.md` is still true at each session start) · `/simplify` after a
big sweep · `EnterWorktree` for a risky experiment.

---

## 4. The handover contract (what makes an agent cheap)

A subagent is cheap only if its brief replaces exploration. Every spec task handed to one must
carry, in this order:

1. **Read exactly these files** (paths + line ranges). Nothing else. Say explicitly what *not*
   to read (e.g. "`design_files/` is irrelevant to this task").
2. **The change**, in one or two sentences, plus the invariant it must preserve.
3. **Done when**: commands with expected output (`npm test` green, a specific `grep` returning
   nothing, a specific test name passing). No "looks right."
4. **Report back with**: a fixed shape — files touched, commands run with results, anything
   skipped and why. Only the main session sees this report, so make it machine-checkable.

The spec template's §4b encodes this. If a brief doesn't fit on one screen, it's two tasks.

---

## 5. Working two sessions at once

- **VS Code session** = orchestrator + builder: plans, edits, commits.
- **Terminal CLI session** = reviewer + deployer: runs `grafcet-reviewer`, `/code-review`,
  the compliance skill, Vercel commands — on its own worktree so it never fights over files.
- Both read the same CLAUDE.md and specs; they talk through `SendMessage`, not through you
  copy-pasting. Discover each other with `ListAgents`.
- The git repo is `grafceto-app/`, not the parent `Grafceto/` folder — `cd` there first.

---

## 6. Keep the lessons: `docs/learning-log.md`

One entry per session: feature used, what it cost, what surprised you, when you'd reach for it
again. Written the same day. Reconciled alongside the spec status and CLAUDE.md when a session
ships — that is the rule this repo already has, applied to learning as well as code.
