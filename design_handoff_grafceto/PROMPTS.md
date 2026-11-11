# Grafceto — Claude Code prompt pack

How to run this: one milestone per prompt, in order, in the repo root with `design_handoff_grafceto/` present. Start each milestone in a fresh session (or after `/clear`) so context stays sharp — CLAUDE.md carries the persistent rules. Don't move on until the milestone's verification gate passes; if it fails, paste the failure back into the same session and let it fix before clearing.

---

## Step 0 — drop this into CLAUDE.md first

```markdown
# Grafceto
Client-side GRAFCET live editor. Vite + React + TS, SVG rendering, no backend.

## Ground truth
- design_handoff_grafceto/README.md — spec
- design_handoff_grafceto/CHECKLIST.md — plan; when it disagrees with the mockups, mockups win
- design_handoff_grafceto/design_files/ — hi-fi HTML prototype (open index.html: artboards A=app, C=error state, D=component states, E=tokens)

## Rules
- Design tokens are CSS custom properties ported verbatim from design_files/styles.css. Never re-encode colors/type/radii as Tailwind utilities.
- Port design_files/engine.js to typed parser.ts/layout.ts — do not rewrite the algorithms.
- Parse failures must never crash the UI; last valid diagram stays dimmed.
- Config changes never mutate the source code.
- No placeholder TODOs. `npm run build` must pass at the end of every milestone.
```

---

## M1 — Tokens & global styles

> Read design_handoff_grafceto/README.md and design_files/styles.css. Port the `:root` design tokens, Google Font imports (Hanken Grotesk, Newsreader, IBM Plex Mono), base resets, and the global `:focus-visible` ring (2px var(--accent), offset 2px) into the skeleton's global stylesheet. Keep them as CSS custom properties. Delete any starter styling that conflicts.
>
> Verify before finishing: (1) devtools computed values on :root match the values shown on artboard E of design_files/index.html, (2) all three fonts load, (3) npm run build passes.

## M2 — Engine port

> Port design_handoff_grafceto/design_files/engine.js into src/lib/parser.ts and src/lib/layout.ts with clean types (GrafcetModel, GrafcetStep, GrafcetTransition, ParseError, layout primitives). Preserve behavior exactly: verbose + compact + branch/join syntax, all error detections (duplicate IDs, unknown step refs, malformed lines, unterminated blocks, empty input). Port design_files/examples.js to src/examples.ts. Add unit tests (vitest): each example parses with the expected step/transition counts; each error case returns a line-numbered error; layout is deterministic (same input → identical coordinates, run twice).
>
> Verify: npm test green, npm run build clean, no `any` in the public types.

## M3 — Diagram renderer

> Port design_files/diagram.jsx to src/components/GrafcetRenderer.tsx. Render from the layout output: steps (double border for initial), action boxes to the right, transition bars with condition labels, branch/join double bars, loop-back connectors, title. Keep the CSS hook classes gf-slabel / gf-tlabel / gf-cond on label groups. Mount it temporarily in App with the Hand Dryer example.
>
> Verify: all three examples visually match the diagrams on artboard A/design_files mockups (open both side by side); Two Hand Control shows the parallel branch and join; SVG stays crisp when browser-zoomed to 200%.

## M4 — App shell & header

> Build the Studio shell per artboard A: 52px header (brand lockup + v0.1 mono badge left; theme toggle icon, Copy code, Examples ▾ menu, Export SVG right), split layout with ~38% editor pane (min 320px) and preview pane. Examples menu is a popover with name + blurb rows, hover = var(--accent-soft). Below 900px, stack editor above preview. Buttons: 29px tall, 8px radius, states per artboard D (component sheet). Wire nothing yet beyond menu open/close (click, Escape, outside click).
>
> Verify: side-by-side match with artboard A chrome; no horizontal overflow at 768/1024/1440; menu keyboard-dismissable; build clean.

## M5 — Editor

> Port design_files/editor.jsx: controlled textarea with a syntax-highlight layer behind it (port highlightDSL), line-number gutter, error-line gutter marks, light and ink themes (header icon toggles). Below it the status bar: green-dot "Parsed successfully" or accent-dot "{n} errors", with clickable error rows that focus the editor and select the offending line. Wire live parsing with useMemo.
>
> Verify: gutter stays aligned while typing and scrolling; a 100+ line file types smoothly; malformed input never breaks highlighting; clicking an error row selects the correct line; states match artboard D's editor rows.

## M6 — Preview canvas

> Port design_files/canvas.jsx: dotted-grid background, centered diagram, drag-pan, wheel + button zoom (25–400%) with % readout, fit view, floating toolbar TOP-RIGHT per artboard A. Ctrl/Cmd+Enter fits. On parse failure keep the last valid diagram visible but dimmed and show the centered PARSE ERROR card exactly per artboard C. Help card bottom-left when an example loads (EXAMPLE key, name, blurb, Hide); reappears on next example load.
>
> Verify: match artboards A and C; panning never selects page text; error card and help card never cover the toolbar; shortcut works.

## M7 — Tab panels

> Build the four tabs per artboard A and design_files/panels.jsx: Code (editor), Examples (gallery cards with LIVE mini-diagram thumbnails rendered by the real engine, blurb, "{n} steps · {m} transitions", accent border on the loaded one; picking loads code + help card and switches to Code), Syntax (the five cheat-sheet blocks — copy text verbatim from panels.jsx), Config (Editor: theme + text size segmented controls; Diagram: three label toggles driving the gf-* CSS classes; Export: background White/Transparent + filename readout). Config lives in React state and never mutates source.
>
> Verify: tabs are real buttons with aria roles; thumbnails show actual diagrams; every Config control visibly affects the preview; text size S/M/L changes only the editor font.

## M8 — Export, clipboard, persistence

> Implement: Export SVG (serialize diagram with white or transparent background per config, download {kebab-title}.svg, disabled while parse invalid, Ctrl/Cmd+S with preventDefault); Export PNG (SVG → Image → temp canvas → PNG download, diagram only); Copy code (Clipboard API + execCommand fallback, button shows "Copied ✓" ~1.5s); localStorage autosave of source + config on change, restored on load, subtle "Saved" hint in the status bar.
>
> Verify: exported SVG opens in a vector tool; PNG shows only the diagram; Cmd+S doesn't open the browser save dialog; hard refresh restores edited code and config.

## M9 — Accessibility & hardening

> Pass: aria-labels on all icon buttons, Tab reachability for header/tabs/toolbar/error rows, aria-live="polite" on parse status, no keyboard traps. Then hardening: throw the edge cases at it — very long labels, a step with 6 actions, multiple initial steps, symbols in conditions ("B1 & !B2 >= 3"), loops to the first step, empty editor — no crashes, graceful degradation.
>
> Verify: complete a full session (load example, edit, break, fix, export) using only the keyboard; console clean across all of the above.

## M10 — Polish, build, deploy

> Final pixel pass against artboards A, C, D: hover/active/focus/disabled on every control per the component sheet. Remove dead code and unused deps. npm run build clean. Deploy to Vercel (static, no env vars) and run the full CHECKLIST.md "Definition of done" against the production URL.
>
> Verify: every checklist item checked on the deployed URL, not just localhost.
