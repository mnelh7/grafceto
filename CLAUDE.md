# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # start Vite dev server with HMR
npm run build     # tsc -b && vite build (type-check + bundle)
npm run lint      # ESLint
npm run preview   # serve the built output locally
npm test          # vitest, single run (npm run test:watch for watch mode)
```

Tests are vitest in the Node environment (no jsdom), colocated as `src/lib/*.test.ts(x)`. They cover
the parser, layout, and SVG export. UI behavior is still verified by hand in the dev server. A
PostToolUse hook in `.claude/settings.json` runs `npm test` after any edit to `src/lib/*.ts` and blocks on failure.

## Project overview

**Grafceto** — a client-side-only tool that parses a custom DSL and renders interactive GRAFCET (IEC 60848 Sequential Function Chart) diagrams as SVG.

Constraints (from `design_handoff_grafceto/CHECKLIST.md`):
- Client-side only — no backend, no server-side rendering
- SVG rendering only (no `<canvas>` for the diagram)
- No heavyweight dependencies
- Must run with `npm install && npm run dev`
- Deploys to Vercel as a static build, no env vars

## Design ground truth

- `design_handoff_grafceto/README.md` — the spec
- `design_handoff_grafceto/CHECKLIST.md` — the milestone plan (supersedes `todo.md`)
- `design_handoff_grafceto/PROOFCHECK.md` — audit of this codebase + the session plan to follow
- `design_handoff_grafceto/PROMPTS.md` — per-milestone prompts (from-scratch reference)
- `design_handoff_grafceto/design_files/` — hi-fi HTML prototype. Open `index.html`:
  artboard A = the app, C = error state, D = component states, E = design tokens.

When this file, the checklist, and the mockups disagree, **the mockups win.**

### Design rules
- Tokens are CSS custom properties ported verbatim from `design_files/styles.css`.
  Tailwind is for layout only (flex/grid/gap/sizing) — never colors, type, radii, or shadows.
- Warm paper/ink palette, terracotta accent (`--accent #C15F3C`). Hanken Grotesk (UI) /
  Newsreader (headings) / IBM Plex Mono (code, labels, badges). Not slate/blue, not system-ui.
- Product name is **Grafceto** with a `v0.1` mono badge — not "GRAFCET Live Generator".
- Buttons: 29px tall, 8px radius. Focus ring: `2px solid var(--accent)`, offset 2px, `:focus-visible` only.
- Parse failures never crash the UI; the last valid diagram stays visible, dimmed, behind the error card.
- Config changes never mutate source code.
- Out of scope: palette/tool strip, Docs modal (replaced by the Syntax tab), the "focus" layout (artboard B).
- No placeholder TODOs. `npm run build` must pass at the end of every session.

## Architecture

Data flows: DSL text → `parser.ts` → `GrafcetModel` → `layout.ts` → `LayoutResult` → SVG renderer (`GrafcetRenderer.tsx`).

### Core library (`src/lib/`)

**`parser.ts`** — converts raw DSL source into a typed `GrafcetModel`. The parser handles three syntax forms:
- **Verbose**: `step S0 "Label" { action "..." }` / `transition T1 from S0 to S1 when "cond"`
- **Compact**: `S0: "Label" / "Action"` / `T1: S0 -> S1 when "cond"`
- **Bare transition**: `S0 -> S1 when "cond"` (auto-generates T-ids)

Key types exported: `GrafcetStep`, `GrafcetTransition` (carries its 1-based source `line`), `GrafcetModel`, `ParseError`, `ParseResult`. A transition with no `when` defaults to condition `"1"`. Errors are line-numbered: an explicit `when` with a missing, unquoted, or unterminated condition (or trailing text), unknown step refs, duplicate step/transition IDs, unclosed step `{` and grafcet blocks. Bare transitions get T-ids after the pass, skipping explicit IDs.

`model` must be `null` whenever `errors.length > 0`, so the app's last-valid-model tracking and the dimmed error state work correctly.

**`layout.ts`** — deterministic top-to-bottom layout engine. BFS from initial steps assigns row numbers; column assignment resolves parallel branches. Outputs `LayoutResult` with pixel-coordinate `LayoutStep[]` and `LayoutTransition[]` plus computed `svgWidth`/`svgHeight`. Layout constants (`STEP_W`, `STEP_H`, `ROW_GAP`, `COL_GAP`, etc.) are exported and used by the renderer.

### App shell (`src/App.tsx`)

- `parse(code)` runs inside `useMemo` on every keystroke
- `lastValidModel` is updated during render (not in an effect) so the preview stays visible (dimmed via opacity) while there are parse errors — there is no error card yet, just the dimming. It is display-only: never exported.
- `AppConfig` lives here and is passed down as props. Current shape: `{ showGrid, showActions, labelPosition: 'inside'|'below' }`. The target shape (editor theme + text size, three diagram label toggles, export background) hasn't landed — that's Session 2/3 work.
- **Export** (SVG + PNG) goes through `src/lib/exportDiagram.tsx`: a fresh `renderToStaticMarkup` of `GrafcetRenderer` (never the live, possibly dimmed DOM) on a white background; PNG draws that SVG onto an offscreen canvas at × `devicePixelRatio`. Filename = kebab-cased parsed title (fallback `grafcet`). Both buttons are disabled while the parse is invalid. `react-dom/server` is imported dynamically so it stays out of the main bundle. Failures only `console.error` (no user feedback until Session 3).
- No localStorage persistence yet (Session 4)
- The preview renders via `PreviewCanvas` (pan/zoom, toolbar, fit-view) wrapping `GrafcetRenderer` (SVG). No error card or help card yet — Session 3.

### Editor panel (`src/components/EditorPanel.tsx`)

Three tabs — **Code**, **Config**, **Examples** — no Syntax tab yet (Session 3). The Code tab is a plain controlled textarea with a line-number gutter and scroll sync; no syntax-highlight layer or error gutter marks yet. Below it sits a status bar (parsed/error count) and an `ErrorList` that shows line-numbered error text but isn't clickable yet — error rows don't focus/select the offending line (Session 3). Tab key inside the editor inserts 2 spaces.

### Rendering (`src/components/GrafcetRenderer.tsx`)

The `gf-slabel` / `gf-tlabel` / `gf-cond` hook classes are **not added yet** — they're a prerequisite for the Config label toggles described in the design plan to hide labels via CSS without touching the model.

### Examples (`src/examples.ts`)

Three built-in examples (`EXAMPLES` array): Electric Hand Dryer (verbose syntax), Conveyor Belt (compact syntax), Two Hand Control (compact + parallel branches). `DEFAULT_EXAMPLE` is the hand dryer.

## Current plan

Follow `design_handoff_grafceto/PROOFCHECK.md`, Sessions 0–4. Each session is one spec in
`docs/specs/` and one entry in `docs/learning-log.md`; `docs/learning-roadmap.md` maps every
session to the Claude Code features it is meant to teach and explains which handoff doc is
authoritative for what.

- **Session 0** — retire `todo.md`, adopt the handoff docs — **done 2026-11-11**
- **Session 1** — P0 behavior bugs (parser error handling, passive wheel listener, export defects), + vitest — **done 2026-12-02**, spec `docs/specs/0002-session-1-p0-bugs-and-vitest.md`
- **Session 2** — restyle to the real design system (tokens, fonts, component states, toolbar top-right) — **next**
- **Session 3** — missing surfaces: error card, clickable error rows, Syntax tab, Examples gallery, Config rebuild, help card, copy feedback, Ctrl/Cmd+S
- **Session 4** — persistence, accessibility, edge-case hardening, pixel pass, Vercel deploy

The old `todo.md` milestone list (M4 palette, M5 docs panel, etc.) is superseded — several of its items are explicitly out of scope now.

## Workflow (idea → exec)

This repo uses a lightweight, native-Claude-Code workflow. **Read `docs/workflow/README.md`** for
the full guide. In short:

- **Specs** live in `docs/specs/` (structured PRD + tasks). Copy `_TEMPLATE.md` or run `/spec <idea>`.
  `PROOFCHECK.md` is the coarse session map; specs are the zoomed-in contracts for active work —
  treat each PROOFCHECK session as one spec.
- **`/spec <idea>`** scaffolds a new numbered spec.
- **Plan mode** (Shift+Tab) for any non-trivial task before editing; the `Explore` / `Plan` agents
  help with recon and planning.
- **`grafcet-reviewer`** subagent reviews diffs against this project's constraints before a PR.
- **`CHANGELOG.md` is the handoff log.** Before changing anything, read its latest entry (state,
  traps, next task). After each change, add an entry at the top in the same commit, using the
  format at the head of that file. Get the timestamp from `date "+%Y-%m-%d %H:%M"`; never guess it.
- **One spec at a time, one task per commit.** When you ship, reconcile the spec status,
  `PROOFCHECK.md`, and this file (`CLAUDE.md`) in the same change — stale memory misleads every
  future session.

## DSL syntax reference

```
grafcet "Title" {
  initial step S0 "Label" {
    action "Action text"
  }
  transition T1 from S0 to S1 when "condition"

  // Compact form:
  S1: "Label" / "Action1" / "Action2"
  T2: S1 -> [S2, S3] when "parallel split"

  // Bare form (auto T-id):
  [S2, S3] -> S4 when "join"
}
```

Comments use `//`. Step and transition IDs must be unique. `when "condition"` is optional (omitted → "1", always true); if present, the condition must be quoted. Transition `from`/`to` can be a single ID or a bracketed list `[S1, S2]`.
