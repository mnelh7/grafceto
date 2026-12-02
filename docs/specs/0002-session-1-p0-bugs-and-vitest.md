# Spec 0002 — Session 1: P0 behavior bugs + vitest

| Field           | Value                                                        |
| --------------- | ------------------------------------------------------------ |
| **ID**          | 0002                                                         |
| **Status**      | done (2026-12-02)                                            |
| **Milestone**   | PROOFCHECK Session 1 → CHECKLIST M2 (tests, error cases) + parts of M8 (export) |
| **Created**     | 2026-11-11                                                   |
| **Branch / PR** | `fix/session-1-p0-bugs` / _TBD_                              |
| **Learning track** | specs · plan mode · `Explore` agent · first `PostToolUse` hook · `grafcet-reviewer` from the terminal |

## 1. Problem — why are we doing this?

The engine and renderer work, but several behaviors are wrong in ways that will poison later
sessions if left: the parser hands back a "valid" model even when there are errors (so the
dimmed-on-error state can't be trusted), wheel-zoom leaks page scroll, SVG export can emit a
dimmed diagram with the wrong filename, Export PNG is an enabled no-op, and there is no test
framework, so none of this is guarded. PROOFCHECK says fix behavior **before** restyling, so
nothing gets polished twice.

## 2. Goal & non-goals

**Goal:** Every item in PROOFCHECK Session 1 is fixed and covered by a vitest case where
testable, with **zero styling changes**.

**Non-goals (explicitly out of scope):**

- Any visual/CSS change — Session 2. (`src/index.css` token work already in the tree stays
  uncommitted and untouched by this spec.)
- New surfaces: error card, Syntax tab, Examples gallery, Config rebuild — Session 3.
- localStorage, a11y pass, deploy — Session 4.
- Wiring `spacing` into layout — remove it instead (Session 2 replaces the whole Config tab).

## 3. Approach / design

- **Files touched:** `src/lib/parser.ts`, `src/components/PreviewCanvas.tsx`, `src/App.tsx`,
  `src/components/EditorPanel.tsx` (only the `spacing` control), `package.json`,
  new `src/lib/parser.test.ts`, new `src/lib/layout.test.ts`.
- **Key decisions:**
  - `ParseResult.model` is `null` iff `errors.length > 0`. Callers already handle null.
  - Transitions must carry their source line in the model (add `line` to `GrafcetTransition`)
    so post-pass validation errors (unknown refs, duplicate IDs) can be located.
  - SVG export renders a **clean** tree with `react-dom/server`'s `renderToStaticMarkup`
    (ships with `react-dom`, no new dep) instead of serializing the live, possibly dimmed node.
  - PNG export draws the SVG string into an offscreen `<canvas>` — allowed, the no-canvas rule
    is about the live diagram (reviewer agent already encodes this exception).
  - Wheel zoom: native `wheel` listener on the canvas ref, `{ passive: false }`, removed on unmount.
- **Dependencies:** `vitest` (dev only). Nothing at runtime.

## 4. Tasks

One commit each, in this order (T0 first so every later task can add a test).

- [x] **T0 — vitest** — _done: vitest 5.1.2, 8 tests, counts confirmed 3/3, 2/2, 4/3._ `npm i -D vitest`; add `"test": "vitest run"` and `"test:watch": "vitest"`;
      create `src/lib/parser.test.ts` asserting the three `EXAMPLES` parse with
      `errors.length === 0` and the expected step/transition counts (Hand Dryer, Conveyor,
      Two Hand Control — read counts from `src/examples.ts`), and `src/lib/layout.test.ts`
      asserting `computeLayout` is deterministic (run twice → deep-equal) and that the
      cyclic Hand Dryer example terminates.
      _Done when:_ `npm test` exits 0 with ≥ 5 passing tests.
- [x] **T1 — model null on errors** — _done: parser returns null on any error; lastValidModel derived during render (T9 App.tsx part)._ — `src/lib/parser.ts:269` currently returns the model when
      `steps.length > 0` even with errors.
      _Done when:_ test "valid step + unknown step reference → `model === null` and one error" passes;
      `App.tsx`'s `lastValidModel` still shows the previous diagram dimmed (manual check).
- [x] **T2 — non-passive wheel listener** — _done: native wheel listener, passive:false, cleaned up on unmount._ — `src/components/PreviewCanvas.tsx:88-103,132`:
      replace the React `onWheel` prop with `addEventListener('wheel', …, { passive: false })`
      on the canvas ref inside a `useEffect` with cleanup.
      _Done when:_ `grep -n "onWheel" src/components/PreviewCanvas.tsx` returns nothing; manual:
      wheel over the canvas zooms and the page does not scroll (test in Chrome).
- [x] **T3 — missing / unterminated condition is an error** — _done: parseCondition helper; bare `when`, unquoted, unterminated, trailing text all error on their line. No `when` at all → condition `"1"` (always true; revised 2026-12-02, was an error)._ — `src/lib/parser.ts:169,217,233`
      default the condition to `'1'` when `when` has no quoted string. Emit a line-numbered error
      for a bare `when` and for an unterminated quote; keep "no `when` clause at all" valid (if
      that is the current contract — confirm with the Hand Dryer example; if any example relies
      on an implicit `'1'`, keep that path and only error on an explicit `when` with no value).
      _Done when:_ tests for `T2: S1 -> S0 when` and `S1 -> S0 when "abc` each yield exactly one
      error whose `line` is the offending line.
- [x] **T4 — unknown-step errors carry a line** — _done: `line` on GrafcetTransition (1-based), used by the unknown-ref check._ — `src/lib/parser.ts:259` emits `line: 0`. Record
      the transition's line on `GrafcetTransition` and use it.
      _Done when:_ test asserts the unknown-ref error's `line` equals the transition's 1-based line;
      `grep -n "line: 0" src/lib/parser.ts` returns nothing.
- [x] **T5 — more detections** — _done: duplicate transition IDs, unclosed step `{` (one error + recovery), unclosed grafcet block; bare T-ids now skip explicit IDs._ — duplicate transition IDs; unterminated `{` step block; missing
      closing `}` of the `grafcet` block.
      _Done when:_ three tests, each asserting one line-numbered error and `model === null`.
- [x] **T6 — SVG export from a clean render** — _done: `src/lib/exportDiagram.tsx`; react-dom/server lazy-loaded (main bundle unchanged); `background` prop on renderer; activeExample removed._ — `src/App.tsx:124-137`: build the SVG string with
      `renderToStaticMarkup(<GrafcetRenderer … faded={false} />)`, prepend a full-size white
      `<rect>`, name the file from the **parsed** title kebab-cased (fallback `grafcet.svg`), not
      `activeExample.title`.
      _Done when:_ ~~manual: break the doc → export → opened file is full opacity;~~ (superseded by T7: export is disabled while broken); change the title
      to `"Foo Bar"` → download is `foo-bar.svg`; `grep -n "activeExample" src/App.tsx` shows it
      no longer drives the filename.
- [x] **T7 — Export PNG** — _done: `buildPngBlob` (offscreen canvas × devicePixelRatio). Both export buttons now disabled while the parse is invalid (README §45 rule, decided 2026-12-02), so the dimmed last-valid diagram is never exported._ — SVG string (from T6) → `Image` → offscreen `<canvas>` at natural size
      (× `devicePixelRatio`) → `toBlob` → download `{kebab-title}.png`.
      _Done when:_ manual: PNG downloads and contains only the diagram on white; button still
      disabled when `hasDiagram` is false.
- [x] **T8 — remove dead `spacing` config** — `src/App.tsx:97,104`, `src/components/EditorPanel.tsx:211-219`.
      _Done when:_ `grep -rn "spacing" src/ | grep -v letter-spacing` returns nothing; build clean.
      _Done:_ removed from `AppConfig`, `DEFAULT_CONFIG`, the Config tab radio and the export test fixture; `Toggle` + `RadioGroup` hoisted to module scope (T9 EditorPanel part).
- [x] **T9 — lint clean** — 6 errors already on `main` (found during T0):
      `App.tsx:118` setState-in-effect for `lastValidModel` (derive it during render instead, e.g.
      a ref or the "store previous value in state" pattern; do it with T1 since T1 changes that contract),
      `EditorPanel.tsx:201,206,211,220` `Toggle` declared inside `ConfigTab` (hoist to module scope;
      do it with T8), `parser.ts:71` `let stepIdSet` → `const`.
      _Done when:_ `npm run lint` exits 0.
      _Done:_ App.tsx part in T1, EditorPanel part in T8, `stepIdSet` → `const` here; `npm run lint` exits 0.

### 4b. Handover brief (for a subagent picking up one task)

Paste only this block plus the one task above:

```
Repo: /Users/mohamedelhuwairis/Desktop/Vibecode/Grafceto/grafceto-app (the git root — not the parent folder)
Read ONLY: the files named in the task, plus CLAUDE.md §Architecture. Do NOT read design_handoff_grafceto/ — irrelevant to Session 1.
Constraints: no styling changes; no new runtime deps; model must be null whenever errors exist; `npm run build` must stay clean.
Done when: the task's check passes. Run it yourself.
Report back with exactly:
  - files changed (path:lines)
  - commands run + last 5 lines of output for each (npm test / npm run build / the grep in the task)
  - anything skipped, and why
```

## 5. Acceptance criteria (the whole spec is done when…)

- [x] `npm test` green (≥ 12 tests; 29), `npm run build` clean, `npm run lint` clean.
- [x] Breaking any example in the editor keeps the previous diagram visible and dimmed; error
      rows show correct line numbers for every case in T3–T5.
- [x] Wheel zoom never scrolls the page.
- [x] SVG and PNG exports of the Hand Dryer open correctly, full opacity, white background,
      filename derived from the document title.
- [x] `git diff main...HEAD -- '*.css'` is empty (no styling touched).

## 6. Verification

1. `npm test` → all green. `npm run build && npm run lint` → clean.
2. `npm run dev`. Load Hand Dryer. Delete a closing `}` → status bar shows errors with line
   numbers; diagram dims but stays. Restore → full opacity.
3. Type `T9: S1 -> S0 when` on its own line → one error on that line. Add `"x` → still one error.
4. Wheel over the canvas → zoom changes, page does not move.
5. Edit the title to `"Foo Bar"`, Export SVG → `foo-bar.svg`, opens full opacity on white.
   Export PNG → `foo-bar.png`, diagram only.
6. Config tab shows no "Spacing" control.
7. From the terminal session: "use grafcet-reviewer to review `git diff main...HEAD`" → no ❌.

## 7. Risks & open questions

- ✅ **T3 contract — resolved 2026-11-11**: no built-in example omits a quoted condition
  (`grep -n "when" src/examples.ts | grep -v '"'` only hits prose in a blurb). So a `when` with no
  quoted string, or no `when` at all, can both become line-numbered errors without breaking the
  examples. **Revised 2026-12-02:** a missing `when` defaults to `"1"` (always true, IEC 60848
  convention); only an explicit `when` with a bad or missing value is an error.
- ⚠️ `renderToStaticMarkup` emits no `xmlns` on nested elements by default — ensure the root
  `<svg>` carries `xmlns="http://www.w3.org/2000/svg"` or the file won't open standalone.
- ⚠️ Fonts in PNG export fall back to system fonts on canvas; acceptable for Session 1 (restyle
  comes in Session 2; revisit font inlining in Session 4's pixel pass).

## 8. Follow-ups (found in the Session 1 review, deliberately deferred)

- **Session 3:** user-visible feedback when an export fails (today only `console.error`); the
  "Export SVG (Ctrl+S)" tooltip names a shortcut that doesn't exist yet; an empty editor shows a
  "Missing grafcet block" error instead of an empty state.
- **Session 4:** text after the grafcet block's closing `}` is silently ignored; no warning when
  no step is `initial` (layout falls back to `steps[0]`, so nothing crashes).

## 9. Changelog

- 2026-11-11 — spec created from PROOFCHECK Session 1 + PROMPTS M2/M8 verification gates.
  Supersedes spec 0001's T1/T2/T4 (export + disabled state); 0001's Docs panel is out of scope
  (replaced by the Syntax tab, Session 3).
- 2026-12-02 — all tasks T0–T9 done; grafcet-reviewer pass: no blockers, one fix (SVG export
  try/catch, `bcc9606`); deferred items recorded in §8. Status → done.
- 2026-12-02 — pre-PR: a transition with no `when` clause is valid again, condition `"1"`
  (IEC 60848 "always true"); explicit `when` errors unchanged.
