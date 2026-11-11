# Handoff: Grafceto — GRAFCET Live Generator

## Overview
Grafceto is a client-side "Mermaid-for-GRAFCET" tool: the user writes a small custom DSL in a left-hand editor and sees a live-rendered SFC/GRAFCET diagram (SVG) on the right, with pan/zoom, examples, an in-app syntax reference, per-document config, and SVG export.

## About the Design Files
Everything in `design_files/` is a **design reference built in HTML** (React via Babel, plain CSS). It is a working prototype — open `design_files/index.html` in a browser to interact with all screens on a pannable canvas — but it is **not production code to ship**. Recreate it in your existing Vite + React + TypeScript skeleton.

**Two exceptions worth porting nearly verbatim (converted to TS):**
- `engine.js` — the DSL parser + deterministic layout engine. It is framework-free, handles verbose/compact/branch syntax, and produces the exact diagrams shown in the mockups. Porting it is far cheaper and safer than rewriting.
- `styles.css` — the design tokens and component CSS. The whole design is driven by CSS custom properties; do **not** translate these into Tailwind utilities (see Design Tokens below).

## Fidelity
**High-fidelity.** Colors, typography, spacing, radii, and copy are final. Recreate pixel-perfectly.

## Artboards (open design_files/index.html)
- **A — Studio** (1240×800): the product. Split pane; this is what you build.
- **B — Focus** (1240×800): alternative editorial layout. **Out of MVP scope** — do not build unless asked; kept for reference.
- **C — Error state** (1240×800): Studio with broken source. Shows the canvas error card, dimmed last-valid diagram, error list, gutter marks, status bar.
- **D — Component sheet** (1240×900): every control in default/hover/active/focus/disabled state.
- **E — Design tokens** (1240×780): live token values, type scale, families, geometry.

## Screens / Views

### Studio (the app)
- **Header** (52px, `--paper`, 1px bottom border `--line`): brand lockup left (logo mark + "Grafceto" + `v0.1` mono badge); right group: editor-theme icon toggle, `Copy code` button, `Examples ▾` menu button, `Export SVG` primary-position button.
- **Left pane** (~38% width, min 320px): tab row `Code · Examples · Syntax · Config` (active = 600 weight + 2px `--accent` underline), then the active panel, then (Code tab) the status bar at bottom (`Parsed successfully` green dot / `{n} errors` accent dot) with clickable error rows beneath when invalid.
- **Right pane**: preview canvas — dotted grid (`--dot` radial-gradient), diagram centered, floating toolbar **top-right** (zoom −/+, % readout, separator, fit button), help card bottom-left when an example loads, error card centered on parse failure.

### Tab panels (left pane)
- **Examples**: vertical gallery of cards — 108px live mini-diagram thumbnail (render the real engine output in a scaled SVG), name, blurb, `{n} steps · {m} transitions` mono stat line; loaded example gets an accent border + "· loaded".
- **Syntax**: DSL cheat-sheet — five titled blocks (Document, Steps, Transitions, Parallel branches, Comments), each a syntax-highlighted code sample + one-line note. Copy is in `panels.jsx`; reuse verbatim.
- **Config**: three groups. *Editor*: theme Light/Ink segmented control, text size Auto/S/M/L. *Diagram*: three toggles — step labels, transition names, conditions (drive CSS classes that hide SVG label groups; they never touch the source code). *Export*: SVG background White/Transparent, plus the computed filename readout.

### Canvas states
- **Valid**: diagram at full opacity.
- **Parse failure**: last valid diagram stays visible **dimmed**; centered card with mono `PARSE ERROR` chip (accent on `--accent-soft`) + message "Diagram paused — fix N errors in the source to re-render."
- **Help card**: `EXAMPLE` mono key, bold name + blurb, `Hide` link button; reappears only when a new example loads.

## Interactions & Behavior
- Live re-parse on every keystroke (useMemo); never crash on invalid input.
- Error rows click → focus editor, select the offending line.
- Pan: drag canvas. Zoom: wheel/buttons (25%–400%). Fit: button or **Ctrl/Cmd+Enter**. **Ctrl/Cmd+S** exports SVG (preventDefault).
- Copy code → button reads "Copied ✓" for ~1.5s.
- Export SVG: serialize the diagram (white or transparent bg per config), download as `{kebab-title}.svg`. Buttons disabled while parse is invalid.
- Editor theme toggle (header icon or Config) swaps light/ink editor without touching the rest of the chrome.
- Hover/active/focus for every control: see artboard D. Focus ring = `2px solid var(--accent)`, offset 2px, `:focus-visible` only.
- **Persistence (add — not in mockups):** autosave source + config to localStorage on change; restore on load; a small "Saved" hint in the status bar is enough.
- **Responsive:** below ~900px stack editor above preview. Keep hit targets ≥ 29px.

## State Management
All local React state, no backend: `code` (string), `parsed` (memo), `tab`, `cfg` {edTheme, edSize, slabels, tlabels, conds, exportBg}, `help` (example card info or null), canvas transform {x, y, scale}, `copied` flag.

## Design Tokens
Canonical source: `styles.css` `:root` block, and artboard E renders them live. Key values (default "comfortable" density, terracotta accent):
- Surfaces: `--paper #FAF7F2`, `--paper-2 #F1EBE1`, `--paper-3 #E9E1D3`
- Text: `--ink #261E14`, `--ink-2 #6B5F4E`, `--ink-3 #9A8D78`
- Lines: `--line rgba(38,30,20,.14)`, `--line-2 rgba(38,30,20,.08)`; accent `--accent #C15F3C`, `--accent-soft rgba(193,95,60,.10)`
- Ink editor: `--ink-bg #201A12`, `--ink-fg #ECE4D6`
- Fonts: Hanken Grotesk (UI), Newsreader (focus headings only), IBM Plex Mono (code, labels, badges) — Google Fonts.
- Radii: buttons 8px (29px tall), cards 12–13px, chips 5–6px. Diagram step radius `--gf-step-radius` (0 = classic square).
- **Do not port tokens to Tailwind utility classes.** Keep them as CSS custom properties (Tailwind can reference them via `var()` if you use it for layout).

## Assets
None — no images or icon fonts. All icons are tiny inline SVGs (see `app.jsx`/`canvas.jsx`). Logo mark is an inline SVG in the `Brand` component.

## Files
- `design_files/index.html` — open in a browser: all 5 artboards on a pannable canvas
- `design_files/engine.js` — parser + layout (port to TS)
- `design_files/diagram.jsx` — SVG renderer + `grafcetSvgString` exporter
- `design_files/editor.jsx` — editor with highlight layer + `highlightDSL`
- `design_files/canvas.jsx` — preview canvas, toolbar, error card
- `design_files/panels.jsx` — Examples/Syntax/Config tab panels
- `design_files/app.jsx` — app shell, header, state wiring
- `design_files/examples.js` — the three built-in examples
- `design_files/styles.css`, `panels.css`, `handoff.css` — all styling
- `CHECKLIST.md` — corrected milestone plan
- `PROMPTS.md` — per-milestone Claude Code prompts with verification gates
