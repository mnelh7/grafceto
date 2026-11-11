/* ───────────────────────────────────────────────────────────────────
   Grafceto engine — DSL parser + deterministic GRAFCET auto-layout.
   Pure vanilla JS, attached to window.Grafceto. No dependencies.

   parse(code)  -> { ok, title, steps, transitions, errors }
   layout(model) -> { width, height, prims }   (prims = drawable primitives)
   ─────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  // ── Parser ─────────────────────────────────────────────────────────
  // Supports both the verbose block form and the compact form, plus
  // [A, B] branch endpoints for parallel split / join.
  function parse(code) {
    const steps = [];          // {id,label,initial,actions[]}
    const stepIndex = {};      // id -> step
    const transitions = [];    // {id, from[], to[], condition}
    const errors = [];         // {line, message}
    let title = '';

    const err = (line, message) => errors.push({ line, message });
    const rawLines = code.split('\n');

    let inGrafcet = false;
    let sawGrafcet = false;
    let current = null;        // step whose { } block is open
    let tCounter = 0;

    const addStep = (id, label, initial, lineNo) => {
      if (stepIndex[id]) {
        err(lineNo, `Duplicate step id "${id}" — each step needs a unique id.`);
        return stepIndex[id];
      }
      const s = { id, label: label || id, initial: !!initial, actions: [] };
      steps.push(s); stepIndex[id] = s;
      return s;
    };

    const parseEndpoints = (raw) => {
      const t = raw.trim();
      if (t.startsWith('[')) {
        return t.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim()).filter(Boolean);
      }
      return [t];
    };

    // pull every "double-quoted" string out of a fragment
    const quoted = (frag) => {
      const out = []; const re = /"([^"]*)"/g; let m;
      while ((m = re.exec(frag))) out.push(m[1]);
      return out;
    };

    for (let i = 0; i < rawLines.length; i++) {
      const lineNo = i + 1;
      let line = rawLines[i];
      // strip // line comments (not inside quotes — simple heuristic)
      const c = line.indexOf('//');
      if (c >= 0) {
        const before = line.slice(0, c);
        if ((before.match(/"/g) || []).length % 2 === 0) line = before;
      }
      line = line.trim();
      if (!line) continue;

      // ── outside the grafcet block ──
      if (!inGrafcet) {
        const g = line.match(/^grafcet\s+"([^"]*)"\s*\{?\s*$/);
        if (g) { title = g[1]; inGrafcet = true; sawGrafcet = true; continue; }
        if (line === '{' && sawGrafcet) { inGrafcet = true; continue; }
        if (/^grafcet\b/.test(line)) { err(lineNo, 'Malformed grafcet header — expected: grafcet "Title" {'); sawGrafcet = true; continue; }
        err(lineNo, 'Everything must live inside a grafcet "..." { } block.');
        continue;
      }

      // ── inside an open step block ──
      if (current) {
        if (line === '}') { current = null; continue; }
        const a = line.match(/^action\s+"([^"]*)"\s*;?$/);
        if (a) { current.actions.push(a[1]); continue; }
        err(lineNo, `Inside step "${current.id}" expected: action "..."  or  }`);
        continue;
      }

      // close the grafcet block
      if (line === '}') { inGrafcet = false; continue; }

      // ── verbose transition ──
      let m = line.match(/^transition\s+(\w+)\s+from\s+(.+?)\s+to\s+(.+?)\s+when\s+"([^"]*)"\s*;?$/);
      if (m) {
        transitions.push({ id: m[1], from: parseEndpoints(m[2]), to: parseEndpoints(m[3]), condition: m[4], line: lineNo });
        continue;
      }

      // ── verbose step (with or without block) ──
      m = line.match(/^(initial\s+)?step\s+(\w+)\s+"([^"]*)"\s*(\{)?\s*$/);
      if (m) {
        const s = addStep(m[2], m[3], !!m[1], lineNo);
        if (m[4]) current = s;
        continue;
      }
      // verbose step missing label
      m = line.match(/^(initial\s+)?step\s+(\w+)\s*(\{)?\s*$/);
      if (m) {
        const s = addStep(m[2], m[2], !!m[1], lineNo);
        if (m[3]) current = s;
        continue;
      }

      // ── compact transition:  T1: A -> B when "..."   /  T1: [A,B] -> C when "..." ──
      m = line.match(/^(\w+)\s*:\s*(.+?)\s*->\s*(.+?)\s+when\s+"([^"]*)"\s*;?$/);
      if (m) {
        transitions.push({ id: m[1], from: parseEndpoints(m[2]), to: parseEndpoints(m[3]), condition: m[4], line: lineNo });
        continue;
      }
      // compact transition w/ arrow but no condition
      m = line.match(/^(\w+)\s*:\s*(.+?)\s*->\s*(.+?)\s*;?$/);
      if (m && line.includes('->')) {
        transitions.push({ id: m[1], from: parseEndpoints(m[2]), to: parseEndpoints(m[3]), condition: '1', line: lineNo });
        continue;
      }

      // ── compact step:  initial S0: "label" / "action" / "action" ──
      m = line.match(/^(initial\s+)?(\w+)\s*:\s*"([^"]*)"\s*(.*)$/);
      if (m) {
        const s = addStep(m[2], m[3], !!m[1], lineNo);
        const rest = m[4] || '';
        if (rest.trim()) {
          // actions appear after slashes:  / "A" / "B"
          quoted(rest).forEach((q) => s.actions.push(q));
        }
        continue;
      }

      err(lineNo, `Couldn't parse this line. Try a step (S0: "label") or transition (T1: S0 -> S1 when "cond").`);
    }

    // ── semantic validation ──
    if (!sawGrafcet) {
      err(1, 'No grafcet block found. Start with:  grafcet "My Title" {');
    }
    transitions.forEach((t) => {
      [...t.from, ...t.to].forEach((id) => {
        if (!stepIndex[id]) err(t.line, `Transition ${t.id} references unknown step "${id}".`);
      });
    });
    if (sawGrafcet && steps.length === 0 && errors.length === 0) {
      err(1, 'The grafcet block is empty — add an initial step to begin.');
    }

    return { ok: errors.length === 0, title, steps, transitions, errors };
  }

  // ── Layout ─────────────────────────────────────────────────────────
  // Layered top-to-bottom. Steps get a level (BFS from initials) and a
  // column (centered, branches spread out). Transitions sit between
  // levels; multi-target → parallel split bar, multi-source → join bar.
  const STEP = 54;          // step box side
  const LEVEL_GAP = 150;    // vertical distance between consecutive step centers
  const COL_GAP = 460;      // horizontal distance between columns (wide enough for action boxes + labels)
  const ACTION_W = 150, ACTION_H = 34, ACTION_GAP = 8, ACTION_LINK = 30;

  function layout(model) {
    const { steps, transitions } = model;
    const byId = {};
    steps.forEach((s) => (byId[s.id] = s));

    // adjacency for leveling (back / cross edges are excluded below)
    const level = {}, col = {};
    const initials = steps.filter((s) => s.initial).map((s) => s.id);
    const roots = initials.length ? initials : (steps[0] ? [steps[0].id] : []);

    // expanded outgoing adjacency (multi from/to flattened to simple edges)
    const out = {}; steps.forEach((s) => (out[s.id] = []));
    transitions.forEach((t) => { t.from.forEach((f) => t.to.forEach((g) => { if (out[f] && byId[g]) out[f].push(g); })); });

    // classify BACK edges via DFS — an edge to a node currently on the stack
    // closes a cycle (an explicit GRAFCET loop / self-loop) and must not drive levels.
    const backEdge = new Set();
    const SEP = '\u0001';
    const state = {};                       // 0/undef = unvisited, 1 = on stack, 2 = done
    const dfs = (u) => {
      state[u] = 1;
      (out[u] || []).forEach((v) => {
        if (state[v] === 1) backEdge.add(u + SEP + v);   // v is an ancestor → back edge
        else if (!state[v]) dfs(v);
      });
      state[u] = 2;
    };
    roots.forEach((r) => { if (!state[r]) dfs(r); });
    steps.forEach((s) => { if (!state[s.id]) dfs(s.id); });   // disconnected components

    // LONGEST-PATH layering over forward edges: a step sits one level below the
    // DEEPEST of its forward parents, so a merge step always clears every branch
    // feeding it (handles selection branches of unequal length).
    roots.forEach((id) => { level[id] = 0; });
    let changed = true, guard = 0;
    while (changed && guard++ < 10000) {
      changed = false;
      transitions.forEach((t) => {
        t.from.forEach((f) => t.to.forEach((g) => {
          if (backEdge.has(f + SEP + g)) return;
          if (level[f] == null) return;
          if (roots.includes(g)) return;                 // initial steps stay at level 0
          const cand = level[f] + 1;
          if (level[g] == null || cand > level[g]) { level[g] = cand; changed = true; }
        }));
      });
    }
    // any unreached steps: stack them below everything
    let maxLvl = 0; Object.values(level).forEach((v) => (maxLvl = Math.max(maxLvl, v)));
    steps.forEach((s) => { if (level[s.id] == null) { level[s.id] = ++maxLvl; col[s.id] = 0; } });

    // ── unified column assignment ───────────────────────────────────
    // Levels are fixed above; recompute EVERY column with one top-down,
    // level-ordered pass that treats AND-parallel and OR-selection
    // identically: a step with >1 forward child fans its children around
    // its own column; a step with >1 forward parent centres on their mean.
    // Reproduces the old columns for linear / loop / parallel exactly and
    // fixes the selection-divergence overlap (multiple transitions out of
    // one step now fan instead of stacking).
    const fparents = {}, fchildren = {};
    steps.forEach((s) => { fparents[s.id] = []; fchildren[s.id] = []; });
    transitions.forEach((t) => {
      t.from.forEach((f) => {
        t.to.forEach((tg) => {
          if (level[f] == null || level[tg] == null) return;
          if (level[tg] <= level[f]) return;            // skip back / self edges (not forward)
          if (!fchildren[f].includes(tg)) fchildren[f].push(tg);
          if (!fparents[tg].includes(f)) fparents[tg].push(f);
        });
      });
    });
    const colsByLevel = {};
    steps.forEach((s) => { (colsByLevel[level[s.id]] = colsByLevel[level[s.id]] || []).push(s.id); });
    Object.keys(colsByLevel).map(Number).sort((a, b) => a - b).forEach((L) => {
      colsByLevel[L].forEach((id) => {
        const ps = fparents[id];
        if (ps.length === 0) {
          // root (keep multi-root spread) or unreached orphan (centre)
          col[id] = (roots.includes(id) && roots.length > 1) ? roots.indexOf(id) - (roots.length - 1) / 2 : 0;
        } else if (ps.length === 1) {
          const p = ps[0], ch = fchildren[p];
          col[id] = (ch.length > 1)
            ? (col[p] || 0) + (ch.indexOf(id) - (ch.length - 1) / 2)   // divergence: fan
            : (col[p] || 0);                                            // linear trunk
        } else {
          col[id] = ps.reduce((a, p) => a + (col[p] || 0), 0) / ps.length; // convergence: mean
        }
      });
    });

    // comb half-height per step (action boxes stack centered on the step)
    const combHalf = (s) => {
      if (!s.actions.length) return STEP / 2;
      const totalH = s.actions.length * ACTION_H + (s.actions.length - 1) * ACTION_GAP;
      return Math.max(STEP / 2, totalH / 2);
    };
    // tallest comb half per level → rows get enough vertical room that the
    // transition bar + condition text always clear a tall action comb.
    const levelHalf = {};
    let topLevel = 0;
    steps.forEach((s) => {
      const L = level[s.id] || 0;
      topLevel = Math.max(topLevel, L);
      levelHalf[L] = Math.max(levelHalf[L] || STEP / 2, combHalf(s));
    });
    // cumulative Y per level with dynamic gaps. Floored at LEVEL_GAP so simple
    // diagrams keep their original spacing; only tall combs push rows apart.
    const TRANS_BAND = 64;   // clear vertical room reserved between two combs for the transition
    const MIN_CLEAR = 26;    // minimum gap between a divergence/convergence bar and the nearest comb edge
    const RAIL_TO_BAR = 26;  // gap between a divergence/convergence/return rail and its bars
    const ENTER_CLEAR = 30;  // (legacy) re-entry clearance fallback
    const RET_GAP = 42;      // return edge: step↔transition gap, matched to the forward-transition rhythm
    const levelY = { 0: 0 };
    for (let L = 1; L <= topLevel; L++) {
      const gap = Math.max(LEVEL_GAP, (levelHalf[L - 1] || STEP / 2) + (levelHalf[L] || STEP / 2) + TRANS_BAND);
      levelY[L] = levelY[L - 1] + gap;
    }

    // pixel positions (centers). `half` = comb half-height, used to place transitions in the clear band.
    const pos = {};
    steps.forEach((s) => {
      pos[s.id] = { cx: (col[s.id] || 0) * COL_GAP, cy: levelY[level[s.id] || 0] || 0, half: combHalf(s) };
    });

    const prims = [];
    const push = (p) => prims.push(p);

    // rightmost x reached by any step's action boxes — return edges route beyond this
    let railX = -Infinity;
    steps.forEach((s) => {
      const p = pos[s.id];
      const ext = p.cx + STEP / 2 + (s.actions.length ? ACTION_LINK + ACTION_W : 0);
      if (ext > railX) railX = ext;
    });
    railX += 46;

    // ── transitions / links ──
    transitions.forEach((t) => {
      const froms = t.from.map((f) => pos[f]).filter(Boolean);
      const tos = t.to.map((g) => pos[g]).filter(Boolean);
      if (!froms.length || !tos.length) return;

      const srcBottom = Math.max(...froms.map((p) => p.cy + STEP / 2));
      const tgtTop = Math.min(...tos.map((p) => p.cy - STEP / 2));
      const midY = (srcBottom + tgtTop) / 2;
      // comb-aware band: place the transition in the genuinely clear space
      // between the bottom of the upper comb and the top of the lower comb.
      const srcCombBottom = Math.max(...froms.map((p) => p.cy + p.half));
      const tgtCombTop = Math.min(...tos.map((p) => p.cy - p.half));
      // Forward band height is taken from per-LEVEL comb extents (not per-step),
      // so every transition between the same two levels shares one height — this
      // keeps a selection divergence/convergence rail straight even when the
      // branches carry different numbers of actions.
      const tLv = Math.min(...t.to.map((g) => (level[g] != null ? level[g] : 0)));
      // For a selection-convergence target (>1 forward parent), align EVERY
      // incoming branch on one rail just below the deepest branch — use the
      // merge step's max parent level, not this transition's own source level
      // (so a short branch's long drop still lands on the shared convergence rail).
      const convTarget = (t.to.length === 1 && fparents[t.to[0]] && fparents[t.to[0]].length > 1) ? t.to[0] : null;
      const sLv = convTarget
        ? Math.max(...fparents[convTarget].map((p) => (level[p] != null ? level[p] : 0)))
        : Math.max(...t.from.map((f) => (level[f] != null ? level[f] : 0)));
      const bandMidY = ((levelY[sLv] || 0) + (levelHalf[sLv] || STEP / 2)
                      + (levelY[tLv] || 0) - (levelHalf[tLv] || STEP / 2)) / 2;

      const multiOut = tos.length > 1;
      const multiIn = froms.length > 1;

      // source spine x — single source uses its column, multi uses mean
      const srcX = froms.reduce((a, p) => a + p.cx, 0) / froms.length;
      const tgtX = tos.reduce((a, p) => a + p.cx, 0) / tos.length;

      if (multiIn) {
        // parallel JOIN: each source drops to a double bar, then one spine to transition
        const joinY = Math.max(srcBottom + 26, srcCombBottom + 22);
        const xs = froms.map((p) => p.cx);
        const x0 = Math.min(...xs), x1 = Math.max(...xs);
        froms.forEach((p) => push({ t: 'line', x1: p.cx, y1: p.cy + STEP / 2, x2: p.cx, y2: joinY }));
        push({ t: 'line', x1: x0 - 16, y1: joinY, x2: x1 + 16, y2: joinY, w: 2 });
        push({ t: 'line', x1: x0 - 16, y1: joinY + 5, x2: x1 + 16, y2: joinY + 5, w: 2 });
        push({ t: 'line', x1: tgtX, y1: joinY + 5, x2: tgtX, y2: tgtTop }); // spine down
        // transition bar
        pushTransition(push, t, tgtX, (joinY + 5 + tgtTop) / 2);
      } else if (multiOut) {
        // parallel SPLIT: source spine to transition, then double bar, then drops
        pushTransition(push, t, srcX, Math.max(midY - 12, srcCombBottom + 26));
        const splitY = tgtTop - 26;
        const xs = tos.map((p) => p.cx);
        const x0 = Math.min(...xs), x1 = Math.max(...xs);
        push({ t: 'line', x1: srcX, y1: srcBottom, x2: srcX, y2: splitY });
        push({ t: 'line', x1: x0 - 16, y1: splitY, x2: x1 + 16, y2: splitY, w: 2 });
        push({ t: 'line', x1: x0 - 16, y1: splitY + 5, x2: x1 + 16, y2: splitY + 5, w: 2 });
        tos.forEach((p) => push({ t: 'line', x1: p.cx, y1: splitY + 5, x2: p.cx, y2: p.cy - STEP / 2 }));
      } else {
        // simple single -> single
        const p0 = froms[0], p1 = tos[0];
        const isBack = (level[t.to[0]] != null && level[t.from[0]] != null)
          ? level[t.to[0]] <= level[t.from[0]] : (p1.cy <= p0.cy);
        if (isBack) {
          // RETURN edge — give the transition the same step↔transition rhythm as a
          // forward transition (RET_GAP), then route around the right rail and
          // re-enter the target with the same generous gap above its comb.
          const barY = srcCombBottom + RET_GAP;
          const turnDown = barY + RAIL_TO_BAR;
          const enterY = (p1.cy - p1.half) - RET_GAP; // breathe above the target comb like a forward gap
          push({ t: 'line', x1: p0.cx, y1: srcBottom, x2: p0.cx, y2: turnDown });
          pushTransition(push, t, p0.cx, barY);
          push({ t: 'line', x1: p0.cx, y1: turnDown, x2: railX, y2: turnDown });
          push({ t: 'line', x1: railX, y1: turnDown, x2: railX, y2: enterY });
          push({ t: 'line', x1: railX, y1: enterY, x2: p1.cx, y2: enterY });
          push({ t: 'line', x1: p1.cx, y1: enterY, x2: p1.cx, y2: p1.cy - STEP / 2 });
          push({ t: 'arrow', x: p1.cx, y: p1.cy - STEP / 2 }); // arrowhead into target top
        } else {
          // forward single -> single. Selection branches read canonically: each
          // branch bar sits a consistent MIN_CLEAR from ITS OWN comb edge (like a
          // plain mid-branch transition), and the shared rail is derived from the
          // bars — so every branch gets the same breathing room and the rail stays
          // straight regardless of differing comb heights or branch lengths.
          const srcDiv = fchildren[t.from[0]] && fchildren[t.from[0]].length > 1;
          const tgtConv = fparents[t.to[0]] && fparents[t.to[0]].length > 1;
          if (tgtConv) {
            // CONVERGENCE: bars MIN_CLEAR below the DEEPEST source comb (shared across
            // the merge group so unequal-length branches align), rail just below.
            const deepBottom = Math.max(...fparents[t.to[0]].map((pid) => {
              const lv = level[pid] || 0;
              return (levelY[lv] || 0) + (levelHalf[lv] || STEP / 2);
            }));
            const barY = deepBottom + MIN_CLEAR;
            const railY = barY + RAIL_TO_BAR;
            push({ t: 'line', x1: p0.cx, y1: srcBottom, x2: p0.cx, y2: railY }); // source branch drop
            pushTransition(push, t, p0.cx, barY);                                 // bar on the drop
            push({ t: 'line', x1: p0.cx, y1: railY, x2: p1.cx, y2: railY });      // convergence rail
            push({ t: 'line', x1: p1.cx, y1: railY, x2: p1.cx, y2: tgtTop });     // spine into merge
          } else if (srcDiv) {
            // DIVERGENCE: bars MIN_CLEAR above the (tallest) branch comb top, rail just above.
            const highTop = (levelY[tLv] || 0) - (levelHalf[tLv] || STEP / 2);
            const barY = highTop - MIN_CLEAR;
            const railY = barY - RAIL_TO_BAR;
            push({ t: 'line', x1: p0.cx, y1: srcBottom, x2: p0.cx, y2: railY }); // source spine to rail
            push({ t: 'line', x1: p0.cx, y1: railY, x2: p1.cx, y2: railY });      // divergence rail
            push({ t: 'line', x1: p1.cx, y1: railY, x2: p1.cx, y2: tgtTop });     // branch drop into target
            pushTransition(push, t, p1.cx, barY);                                 // bar on the branch drop
          } else if (Math.abs(p0.cx - p1.cx) < 0.5) {
            // plain linear: comb-aware midpoint
            push({ t: 'line', x1: p0.cx, y1: srcBottom, x2: p0.cx, y2: tgtTop });
            pushTransition(push, t, p0.cx, bandMidY);
          } else {
            // off-column linear (rare): elbow at the comb-aware midpoint
            push({ t: 'line', x1: p0.cx, y1: srcBottom, x2: p0.cx, y2: bandMidY });
            push({ t: 'line', x1: p0.cx, y1: bandMidY, x2: p1.cx, y2: bandMidY });
            push({ t: 'line', x1: p1.cx, y1: bandMidY, x2: p1.cx, y2: tgtTop });
            pushTransition(push, t, (p0.cx + p1.cx) / 2, bandMidY);
          }
        }
      }
    });

    // ── steps + actions ──
    steps.forEach((s) => {
      const p = pos[s.id];
      push({ t: 'step', x: p.cx - STEP / 2, y: p.cy - STEP / 2, w: STEP, h: STEP, id: s.id, initial: s.initial });
      // descriptive name to the left of the box, right-aligned
      if (s.label && s.label !== s.id) push({ t: 'slabel', x: p.cx - STEP / 2 - 12, y: p.cy, text: s.label });
      // actions: stacked boxes to the right, linked with a comb
      if (s.actions.length) {
        const linkX = p.cx + STEP / 2;
        const boxX = linkX + ACTION_LINK;
        const totalH = s.actions.length * ACTION_H + (s.actions.length - 1) * ACTION_GAP;
        let ay = p.cy - totalH / 2;
        push({ t: 'line', x1: linkX, y1: p.cy, x2: boxX, y2: p.cy }); // link to step
        if (s.actions.length > 1) {
          push({ t: 'line', x1: boxX, y1: ay + ACTION_H / 2, x2: boxX, y2: ay + totalH - ACTION_H / 2 }); // comb spine
        }
        s.actions.forEach((a) => {
          push({ t: 'action', x: boxX, y: ay, w: ACTION_W, h: ACTION_H, label: a });
          if (s.actions.length > 1) push({ t: 'line', x1: boxX, y1: ay + ACTION_H / 2, x2: boxX, y2: ay + ACTION_H / 2 });
          ay += ACTION_H + ACTION_GAP;
        });
      }
    });

    // ── compute bounds, then translate everything into positive space ──
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const bump = (x, y) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
    prims.forEach((p) => {
      if (p.t === 'line') { bump(p.x1, p.y1); bump(p.x2, p.y2); }
      else if (p.t === 'condition' || p.t === 'tlabel') { bump(p.x - 30, p.y - 12); bump(p.x + 170, p.y + 12); }
      else if (p.t === 'slabel') { bump(p.x - 150, p.y - 12); bump(p.x + 8, p.y + 12); }
      else if (p.t === 'arrow') { bump(p.x - 6, p.y - 9); bump(p.x + 6, p.y + 1); }
      else { bump(p.x, p.y); bump(p.x + p.w, p.y + p.h); }
    });
    if (!isFinite(minX)) { minX = minY = 0; maxX = maxY = 100; }

    const PAD = 56;
    const dx = PAD - minX, dy = PAD - minY;
    prims.forEach((p) => {
      if (p.t === 'line') { p.x1 += dx; p.y1 += dy; p.x2 += dx; p.y2 += dy; }
      else { p.x += dx; p.y += dy; }
    });

    return { width: (maxX - minX) + PAD * 2, height: (maxY - minY) + PAD * 2, prims };
  }

  // a transition: short horizontal bar across the spine, id label left, condition right
  function pushTransition(push, t, x, y) {
    push({ t: 'line', x1: x - 16, y1: y, x2: x + 16, y2: y, w: 3, bar: true });
    push({ t: 'tlabel', x: x - 22, y, text: t.id, align: 'end' });
    push({ t: 'condition', x: x + 22, y, text: t.condition, align: 'start' });
  }

  window.Grafceto = { parse, layout };
})();
