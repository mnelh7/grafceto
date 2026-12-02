# Grafceto — proofcheck of `grafceto-app` + pick-up plan

Reviewed the existing Vite/React/TS app against `README.md` + the artboards in `design_files/`. Summary: the engine, layout math, and pan/zoom are good and worth keeping. The app is executing the **pre-correction** plan (`todo.md`): blue/slate Tailwind palette, system fonts, top-center zoom pill, Docs modal, palette strip, tabs without Syntax. Fix behavior first, restyle second, then build the new surfaces — in that order, so nothing gets polished twice.

---

## Session 0 — replace the plan (2 min, do this first)

- Delete `todo.md`, or rename it `todo.legacy.md` and add at the top: `SUPERSEDED by design_handoff_grafceto/CHECKLIST.md`.
- Copy `design_handoff_grafceto/` into the repo root, commit.
- Paste the CLAUDE.md block from `PROMPTS.md` Step 0.

Reason: several todo.md items (M10 palette strip, M12 Docs modal, Mermaid-blue styling, top-center toolbar) actively contradict the final design. Leaving it in the repo means Claude Code keeps building against it.

---

## Session 1 — P0 behavior bugs (design-independent, do before restyling)

> **Status: done 2026-12-02** — spec `docs/specs/0002-session-1-p0-bugs-and-vitest.md`, branch
> `fix/session-1-p0-bugs`. All 8 items fixed (item 7: PNG implemented; item 8: `spacing` removed),
> plus vitest (29 tests) and lint clean. Deferred follow-ups are in the spec's §8.

Prompt:

> Fix these bugs. Don't change any styling in this session.
>
> 1. `src/lib/parser.ts` — the result returns a non-null `model` whenever at least one step parsed, even when `errors.length > 0`. Make `model` null whenever there are errors, so `App.tsx`'s `lastValidModel` only ever holds a genuinely valid model and the faded/error state triggers correctly.
> 2. `src/components/PreviewCanvas.tsx` — wheel zoom calls `preventDefault()` inside a React `onWheel` handler, which is passive in Chrome; page scroll leaks through. Attach a native `wheel` listener on the canvas ref with `{ passive: false }` and remove it on unmount.
> 3. `src/lib/parser.ts` — a transition with a missing condition (`T2: S1 -> S0 when`) is silently accepted with condition `"1"`. Make it a line-numbered error. Same for a `when` clause with an unterminated quote.
> 4. `src/lib/parser.ts` — unknown-step-reference errors are emitted with `line: 0`. Record the line of the offending transition so the error is clickable/locatable.
> 5. `src/lib/parser.ts` — add detection for: duplicate transition IDs, unterminated `{` block, and missing closing brace on the `grafcet` block.
> 6. `src/App.tsx` — SVG export serializes the live DOM node, so a faded diagram exports at `opacity: 0.3`. Serialize from a clean render instead, add a white background rect, and derive the filename from the **parsed** document title (kebab-cased), not `activeExample.title` — the current filename is wrong as soon as the user edits or writes their own document.
> 7. `src/App.tsx` — the Export PNG button is an enabled no-op. Either implement it (SVG string → Image → canvas → PNG download) or disable it with a title attribute until M8.
> 8. Remove the Config "Spacing" control or wire it into `layout.ts` — it currently holds state that nothing reads.
>
> Add vitest cases for 3, 4, and 5. Verify: `npm test` green, `npm run build` clean, and breaking a document leaves the previous diagram visible while the new error card logic reports the right line numbers.

---

## Session 2 — restyle to the real design (M1 of PROMPTS.md, expanded)

This is the big one. The design system is currently inline Tailwind utilities in slate/blue; the target is CSS custom properties in warm paper/ink with a terracotta accent.

Prompt:

> Read `design_handoff_grafceto/design_files/styles.css` and open `design_files/index.html` (artboards A, D, E). Port the `:root` token block verbatim into `src/index.css` as CSS custom properties, plus the Google Font imports (Hanken Grotesk, Newsreader, IBM Plex Mono) and the global `:focus-visible` ring (2px `var(--accent)`, offset 2px).
>
> Then sweep every component and replace the slate/blue Tailwind color, font, radius, and shadow utilities with the tokens. Keep Tailwind for layout only (flex, grid, gap, sizing) — never for colors, type, or radii. Specific corrections while you're in each file:
> - Brand: "Grafceto" with the inline logo mark and a `v0.1` mono badge — not "GRAFCET Live Generator".
> - Buttons: 29px tall, 8px radius, states exactly per artboard D (default/hover/active/focus/disabled).
> - Move the zoom toolbar from top-center to **top-right**, add the % readout and separator per artboard A.
> - Editor gets light **and ink** themes; the header icon toggles them.
>
> Verify: computed `:root` values match artboard E; every control's four states match artboard D; no slate-*/blue-* utility classes remain; build clean.

---

## Session 3 — the missing surfaces (M6/M7)

In priority order, all designed and ready to copy from `design_files/`:

1. **Parse-error card + dimmed diagram** on the canvas (artboard C) — now possible because of Session 1 fix #1.
2. **Clickable error rows** that focus the editor and select the offending line.
3. **Syntax tab** — the five cheat-sheet blocks from `panels.jsx`. This replaces the Docs modal; delete the dead Docs button.
4. **Examples tab** — gallery cards with live mini-diagram thumbnails and step/transition counts (`ExamplesPanel` in `panels.jsx`).
5. **Config tab** — rebuild contents to match: editor theme + text size, three diagram label toggles, export background. Drop the old options.
6. **Help card** bottom-left on example load.
7. **Copy code** feedback ("Copied ✓", ~1.5s) and the promised **Ctrl/Cmd+S** export shortcut.

---

## Session 4 — persistence, a11y, deploy

Follow `PROMPTS.md` M8–M10 unchanged: localStorage autosave + restore, aria/keyboard pass, edge-case hardening, pixel pass, Vercel.

---

## What NOT to build

- **Palette / tool strip** (old M10) — decorative, no function. Cut.
- **Docs modal** (old M12) — replaced by the Syntax tab.
- **Focus layout** (artboard B) — reference only, out of MVP scope.

---

## Keep as-is (reviewed, no changes needed)

- `src/lib/layout.ts` — row assignment, branch/join handling, and coordinate math match the mockups.
- `src/components/GrafcetRenderer.tsx` — primitive rendering is correct; only needs the `gf-slabel` / `gf-tlabel` / `gf-cond` hook classes added for the Config toggles.
- Pan/drag implementation in `PreviewCanvas.tsx` (aside from bug 2).
- Vite/TS/Vercel setup.
