# Changelog

Handoff log for agents and humans. **Newest first.** Read the latest entry before changing
anything; add one after each change, in the same commit. Timestamp from
`date "+%Y-%m-%d %H:%M"` (local); never guess it. Fill in the previous entry's commit hash
(`—` until then) when you write the next one.

Entry format (Watch out is optional; everything else is required, 1–2 lines each):

```
### YYYY-MM-DD HH:MM · <spec> <task> · <short hash or —>
**Changed:** what and why, in a sentence or two.
**Files:** paths touched.
**State:** tests N/N · build ✓/✗ · lint ✓/✗ (what's left)
**Watch out:** non-obvious decisions or traps.
**Next:** the next task.
```

## Session 1 — P0 bugs + vitest · spec 0002 · branch `fix/session-1-p0-bugs`

### 2026-12-02 16:14 · 0002 PR #3 review fixes · —
**Changed:** Braces inside "quotes" no longer count as block structure (a `}` in a label silently
dropped later transitions; a `{` failed a valid parse). A step's `{` may sit on its own line again.
`//` inside quotes is no longer cut as a comment.
**Files:** src/lib/parser.ts, src/lib/parser.test.ts
**State:** tests 35/35 · build ✓ · lint ✓
**Watch out:** left for later sessions (pre-existing or minor): empty `[ , ]` id list passes
validation (Session 4); fit-view resets on every valid keystroke (Session 3/4); errors aren't
sorted by line (Session 3); filename drops accents; object URL revoked at 0 ms (Session 4).
**Next:** merge PR #3 (author), then Session 2 spec.

### 2026-12-02 15:21 · 0002 pre-PR: optional `when` · 495f700
**Changed:** A transition with no `when` clause (all three forms) is valid again with condition `"1"`
(always true, IEC 60848). An explicit `when` that is bare, unquoted, unterminated, or followed by text is still an error.
**Files:** src/lib/parser.ts, src/lib/parser.test.ts, CLAUDE.md, spec 0002
**State:** tests 31/31 · build ✓ · lint ✓
**Watch out:** this reverses the T3 note below ("a transition with no `when` at all is now an error").
**Next:** open the PR `fix/session-1-p0-bugs` → `main` (when asked), then Session 2 spec.

### 2026-12-02 15:07 · 0002 acceptance · 056248a
**Changed:** Session 1 closed out (docs only). Learning-log entry; CLAUDE.md reconciled (`npm test`,
vitest + hook, `AppConfig` without `spacing`, export path, parser errors, Session 1 done / 2 next);
PROOFCHECK and spec 0002 marked done.
**Files:** docs/learning-log.md, CLAUDE.md, design_handoff_grafceto/PROOFCHECK.md, spec 0002
**State:** tests 29/29 · build ✓ · lint ✓
**Watch out:** deferred review items live in spec 0002 §8: Session 3 (export error feedback,
Ctrl+S tooltip with no shortcut, empty-editor empty state); Session 4 (text after closing `}`
ignored, no warning when no step is `initial`).
**Next:** open the PR `fix/session-1-p0-bugs` → `main` (when asked), then Session 2 spec.

### 2026-12-02 15:05 · 0002 review fix · bcc9606
**Changed:** `handleExportSVG` now catches failures (`console.error`), like `handleExportPNG`, so a
rejected lazy `react-dom/server` import (offline, stale chunk after a deploy) is no longer an unhandled rejection.
**Files:** src/App.tsx
**State:** tests 29/29 · build ✓ · lint ✓
**Watch out:** still no user-visible export error; that's Session 3.
**Next:** Session 1 acceptance (docs only): learning log, CLAUDE.md, PROOFCHECK, spec 0002 status.

### 2026-12-02 14:53 · 0002 T9 · 7f80704
**Changed:** `let stepIdSet` → `const` in the parser (never reassigned). Lint is now clean; all spec 0002 tasks done.
**Files:** src/lib/parser.ts, spec 0002
**State:** tests 29/29 · build ✓ · lint ✓
**Next:** Session 1 acceptance: grafcet-reviewer pass on the branch, learning-log entry, reconcile CLAUDE.md (stale: `spacing`, exports, "no test framework") + PROOFCHECK, then PR.

### 2026-12-02 14:46 · 0002 T8 (+ T9 EditorPanel part) · 5ce2e86
**Changed:** Removed the dead `spacing` config (nothing read it) and its Config-tab radio. Hoisted
`Toggle` and `RadioGroup` out of `ConfigTab` to module scope (components defined inside a component remount every render).
**Files:** src/App.tsx, src/components/EditorPanel.tsx, src/lib/exportDiagram.test.tsx, spec 0002
**State:** tests 29/29 · build ✓ · lint ✗ (1: `let stepIdSet` in parser)
**Watch out:** Session 2/3 rebuilds the Config tab; don't re-add `spacing` unless it's wired into `layout.ts`.
**Next:** T9 — `let stepIdSet` → `const` so `npm run lint` exits 0.

### 2026-12-02 14:40 · changelog · 53c46d8
**Changed:** Added this CHANGELOG.md (backfilled T0–T7) and a CLAUDE.md rule to read and update it.
**Files:** CHANGELOG.md, CLAUDE.md
**State:** tests 29/29 · build ✓ · lint ✗ (5: `Toggle` ×4 in EditorPanel, `let stepIdSet` in parser)
**Next:** T8 — remove dead `spacing` config, hoist `Toggle` to module scope (clears 4 lint errors).

### 2026-12-02 14:34 · 0002 T7 · 7e4aec4
**Changed:** Export PNG implemented (clean SVG string → Image → offscreen canvas at natural size ×
devicePixelRatio → `toBlob`). Both export buttons are now disabled while the parse is invalid.
**Files:** src/lib/exportDiagram.tsx, src/App.tsx, spec 0002
**State:** tests 29/29 · build ✓ · lint ✗ (5, unchanged)
**Watch out:** `exportModel` is `parseResult.model` only, never `lastValidModel` (handoff README §45:
"disabled while parse is invalid"); the dimmed diagram is display-only. Export failures only
`console.error`: there's no feedback UI until Session 3. PNG text uses system fonts (accepted until Session 4).
**Next:** T8.

### 2026-12-02 14:23 · 0002 T6 · 1f4fdad
**Changed:** SVG export renders a fresh, never-dimmed tree via `renderToStaticMarkup` on a white
background, instead of serializing the live DOM node. Filename = kebab-cased parsed title
(fallback `grafcet`). `activeExample` state removed.
**Files:** src/lib/exportDiagram.tsx (new), src/lib/exportDiagram.test.tsx (new),
src/components/GrafcetRenderer.tsx (`background` prop), src/App.tsx
**State:** tests 29/29 · build ✓ · lint ✗ (5)
**Watch out:** `react-dom/server` is imported dynamically inside `buildSvgString` (now async).
A static import adds ~190 kB to the main bundle. `downloadBlob` revokes the URL on the next tick, not synchronously.
**Next:** T7.

### 2026-12-02 14:14 · 0002 T5 · 3a56104
**Changed:** Parser detects duplicate transition IDs, unclosed step `{` (one error on the step's
opening line, then recovers), and an unclosed grafcet block (error on the header line). Non-action lines
inside a step body are now errors instead of being silently dropped.
**Files:** src/lib/parser.ts, src/lib/parser.test.ts
**State:** tests 23/23 · build ✓ · lint ✗ (5)
**Watch out:** bare transitions (`S0 -> S1`) get their T-ids *after* the pass, skipping explicit
IDs, so `S0 -> S1` + `T1: …` yields T2, T1. Only a step opened with `{` (depth ≥ 2) is closed by `}`.
**Next:** T6.

### 2026-12-01 14:34 · 0002 T4 · 4532654
**Changed:** `GrafcetTransition` gained `line` (1-based); unknown-step errors use it instead of `line: 0`.
**Files:** src/lib/parser.ts, src/lib/parser.test.ts
**State:** tests 18/18 · build ✓ · lint ✗ (5)
**Next:** T5.

### 2026-12-01 14:31 · 0002 T3 · 11d12ab
**Changed:** Transitions no longer default to condition `'1'`. A shared `parseCondition` requires
exactly `when "…"` after the target; missing, bare, unquoted, or unterminated conditions and trailing
text are line-numbered errors.
**Files:** src/lib/parser.ts, src/lib/parser.test.ts
**State:** tests 16/16 · build ✓ · lint ✗ (5)
**Watch out:** a transition with no `when` at all is now an error (spec §7 allows it; no example relies on it).
**Next:** T4.

### 2026-12-01 14:24 · 0002 T2 · 1e2de87
**Changed:** Wheel zoom uses a native `wheel` listener with `{ passive: false }` (in a `useEffect`
with cleanup), so `preventDefault` works and the page no longer scrolls.
**Files:** src/components/PreviewCanvas.tsx
**State:** tests 9/9 · build ✓ · lint ✗ (5)
**Next:** T3.

### 2026-12-01 14:22 · 0002 T1 (+ T9 App.tsx part) · b6978b6
**Changed:** `parse()` returns `model: null` whenever `errors.length > 0`. `lastValidModel` is
updated during render instead of via setState-in-effect.
**Files:** src/lib/parser.ts, src/lib/parser.test.ts, src/App.tsx
**State:** tests 9/9 · build ✓ · lint ✗ (5, down from 6)
**Next:** T2.

### 2026-12-01 14:06 · 0002 hook · 5d8a733
**Changed:** PostToolUse hook runs `npm test` after any edit to `src/lib/*.ts` and blocks on failure.
Spec 0002 gained T9 (lint clean).
**Files:** .claude/settings.json, spec 0002
**Watch out:** during multi-edit changes the hook reports failures for intermediate states;
only the result after the last edit matters.
**Next:** T1.

### 2026-12-01 14:05 · 0002 T0 · b0f05c3
**Changed:** vitest added (`npm test`, `npm run test:watch`), with tests for example parse counts
and layout determinism / cycle termination.
**Files:** package.json, src/lib/parser.test.ts, src/lib/layout.test.ts
**State:** tests 8/8 · build ✓ · lint ✗ (6 pre-existing on main)
**Next:** T1.
