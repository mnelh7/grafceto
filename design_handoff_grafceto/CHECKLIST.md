# Grafceto — corrected implementation checklist

Supersedes the earlier draft. Key changes: matches the final mockups (warm paper/ink design, terracotta accent — NOT Mermaid-blue), Docs modal → **Syntax tab**, decorative palette strip **cut**, Examples is a **gallery tab with live thumbnails**, Config contents match artboard, toolbar is **top-right**, adds **localStorage persistence**, tokens stay **CSS custom properties** (no Tailwind translation of the design system).

Assumes the Vite + React + TS skeleton already runs. Target: Vercel static deployment, fully client-side.

## Global rules
- [ ] Fully client-side; no backend.
- [ ] SVG rendering, not canvas.
- [ ] Match `design_files/` mockups pixel-perfectly; when this checklist and the mockups disagree, the mockups win.
- [ ] Port `design_files/styles.css` tokens as CSS custom properties verbatim. Tailwind (if kept) is for layout utilities only — never re-encode colors/type/radii as utility classes.
- [ ] Port `design_files/engine.js` to `src/lib/parser.ts` + `src/lib/layout.ts` rather than rewriting.
- [ ] Clean TS types: GrafcetModel, GrafcetStep, GrafcetTransition, ParseError, Layout primitives.
- [ ] No placeholder TODOs in final code.

## M1 — Tokens & global styles
- [ ] Port `:root` tokens, font imports (Hanken Grotesk, Newsreader, IBM Plex Mono), base resets from `styles.css`.
- [ ] Global `:focus-visible` ring: 2px `--accent`, offset 2px.
**Verify:** artboard E values match computed styles in devtools; fonts load; build passes.

## M2 — Engine port (parser + layout)
- [ ] Port `engine.js` → typed `parser.ts` + `layout.ts`. Verbose, compact, branch/join syntax; all error cases (dup IDs, unknown step refs, malformed lines, unterminated blocks, empty input).
- [ ] Port `examples.ts` (Hand Dryer, Conveyor, Two Hand Control).
- [ ] Unit tests: 3 examples parse; each error case yields a line-numbered error; same input → same coordinates.
**Verify:** `npm test` green; `npm run build` clean.

## M3 — Diagram renderer
- [ ] Port `diagram.jsx` → `GrafcetRenderer.tsx`: double-border initial steps, action boxes right of steps, transition bars + condition labels, branch/join double bars, loop-back connectors, title.
- [ ] Label groups carry classes (`gf-slabel`, `gf-tlabel`, `gf-cond`) so Config can hide them via CSS.
**Verify:** all 3 examples render identical to mockups; Two Hand Control shows parallel branch + join; crisp at any zoom.

## M4 — App shell & header
- [ ] Studio layout: 52px header, ~38% editor pane (min 320px), preview pane.
- [ ] Header: Brand lockup + v0.1 badge; theme toggle icon button; Copy code; Examples ▾ menu (name + blurb rows, hover `--accent-soft`); Export SVG.
- [ ] Below ~900px: stack editor above preview.
**Verify:** matches artboard A chrome; menu opens/closes on click/Escape/outside click; no horizontal overflow at 768/1024/1440.

## M5 — Editor
- [ ] Controlled textarea + highlight layer (`highlightDSL` port), line-number gutter, error-line gutter marks, light + ink themes.
- [ ] Status bar: green-dot "Parsed successfully" / accent-dot "{n} errors"; clickable error rows (jump to + select line).
**Verify:** typing stays smooth ≥100 lines; gutter aligns; malformed code never crashes highlighting; error-row click selects the right line.

## M6 — Preview canvas
- [ ] Dotted grid, centered diagram, drag-pan, wheel/button zoom (25–400%), fit view, top-right toolbar with % readout.
- [ ] Ctrl/Cmd+Enter fits view.
- [ ] Parse failure: keep last valid diagram dimmed; show centered PARSE ERROR card (artboard C).
- [ ] Help card bottom-left on example load, Hide button, reappears on next example.
**Verify:** matches artboards A + C; pan doesn't select text; card never blocks the toolbar.

## M7 — Tab panels
- [ ] Tabs: Code · Examples · Syntax · Config (buttons, aria roles).
- [ ] Examples: gallery cards with live mini-diagram thumbnails, blurb, step/transition counts, loaded state; picking one loads code + help card and returns to Code tab.
- [ ] Syntax: five cheat-sheet blocks with highlighted samples (copy from `panels.jsx`).
- [ ] Config: editor theme + text size; three diagram label toggles; export background. Config never mutates source code.
**Verify:** matches artboard A tab states; thumbnails render real diagrams; every toggle visibly affects the preview.

## M8 — Export, clipboard, persistence
- [ ] Export SVG (white/transparent bg per config), filename `{kebab-title}.svg`; disabled while invalid; Ctrl/Cmd+S shortcut.
- [ ] Export PNG (serialize SVG → temp canvas → download).
- [ ] Copy code with Clipboard API + fallback; "Copied ✓" feedback.
- [ ] localStorage autosave of source + config; restore on load.
**Verify:** SVG opens in a vector editor; PNG contains only the diagram; refresh restores work; Cmd+S doesn't trigger browser save dialog.

## M9 — Accessibility & hardening
- [ ] aria-labels on icon buttons; keyboard reachability for header, tabs, toolbar, error rows; aria-live on parse status.
- [ ] Edge cases: long labels, many actions, multiple initial steps, symbols in conditions, loops — no crashes, graceful degradation.
**Verify:** full keyboard pass without a mouse; no console errors across all examples + malformed input.

## M10 — Final polish, build, deploy
- [ ] Pixel pass against artboards A/C/D (hover, active, focus, disabled per component sheet).
- [ ] Remove dead code; `npm run build` clean; deploy to Vercel.
**Verify:** production URL: all examples, export, copy, tabs, shortcuts, responsive stack, persistence work; console clean.

## Definition of done
Everything above verified on the deployed Vercel URL, matching `design_files/index.html` artboards A, C, D, E.
