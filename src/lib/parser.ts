export interface GrafcetStep {
  id: string;
  label: string;
  initial: boolean;
  actions: string[];
}

export interface GrafcetTransition {
  id: string;
  from: string[];
  to: string[];
  condition: string;
  /** 1-based source line, used to locate post-pass validation errors. */
  line: number;
}

export interface GrafcetModel {
  title: string;
  steps: GrafcetStep[];
  transitions: GrafcetTransition[];
}

export interface ParseError {
  line: number;
  message: string;
}

export interface ParseResult {
  model: GrafcetModel | null;
  errors: ParseError[];
}

// ──────────────────────────────────────────────────────────
// Tokenizer helpers
// ──────────────────────────────────────────────────────────

// Cuts a `//` comment, but only one outside "quotes" (so `when "a // b"` survives).
function stripInlineComment(s: string): string {
  let inQuote = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '"') inQuote = !inQuote;
    else if (!inQuote && s[i] === '/' && s[i + 1] === '/') return s.slice(0, i).trimEnd();
  }
  return s.trimEnd();
}

// Counts `ch` outside "quotes", so a brace in a label or condition isn't structure.
function countOutsideQuotes(s: string, ch: string): number {
  let n = 0;
  for (const c of s.replace(/"[^"]*"/g, '')) if (c === ch) n++;
  return n;
}

function unquote(s: string): string {
  const m = s.match(/^"([^"]*)"$/);
  return m ? m[1] : s.trim();
}

function parseIdList(s: string): string[] {
  // "[S1, S2]" or "S1"
  const trimmed = s.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed.slice(1, -1).split(',').map(x => x.trim()).filter(Boolean);
  }
  return [trimmed];
}

// Reads the text after a transition's target. `when "cond"` is optional:
// omitted → "1" (always true, IEC 60848). If present it must be exactly `when "cond"`.
function parseCondition(rest: string): { condition: string } | { error: string } {
  const r = rest.trim();
  if (!r) return { condition: '1' };
  const ok = r.match(/^when\s+"([^"]*)"$/);
  if (ok) return { condition: ok[1] };
  if (/^when$/.test(r)) return { error: '`when` needs a quoted condition, e.g. when "start"' };
  if (/^when\s+"[^"]*$/.test(r)) return { error: 'Unterminated quote in condition' };
  if (/^when\s+"[^"]*"/.test(r)) return { error: `Unexpected text after condition: ${r.slice(0, 60)}` };
  if (/^when\s/.test(r)) return { error: 'Condition must be quoted, e.g. when "start"' };
  return { error: `Unexpected text after transition target: ${r.slice(0, 60)}` };
}

// True for lines that start a step or transition (any syntax form).
function looksLikeDeclaration(s: string): boolean {
  return /^(initial\s+)?step\s|^transition\s|^(initial\s+)?\w+\s*:|->/.test(s);
}

// ──────────────────────────────────────────────────────────
// Main parser
// ──────────────────────────────────────────────────────────

export function parse(source: string): ParseResult {
  const errors: ParseError[] = [];
  const lines = source.split('\n');

  const model: GrafcetModel = { title: '', steps: [], transitions: [] };

  let inGrafcetBlock = false;
  let blockDepth = 0;

  // For multi-line verbose step/transition
  let currentStep: GrafcetStep | null = null;
  let currentStepLineNum = 0;

  // Bare transitions get their T-id after the pass, skipping explicit IDs.
  const autoIdTransitions: GrafcetTransition[] = [];
  let grafcetClosed = false;
  const stepIdSet = new Set<string>();

  function addError(lineNum: number, msg: string) {
    errors.push({ line: lineNum + 1, message: msg });
  }

  function finalizeStep() {
    if (currentStep) {
      if (stepIdSet.has(currentStep.id)) {
        addError(currentStepLineNum, `Duplicate step ID: ${currentStep.id}`);
      } else {
        stepIdSet.add(currentStep.id);
        model.steps.push(currentStep);
      }
      currentStep = null;
    }
  }

  // First pass: find grafcet block header
  let grafcetHeaderLine = -1;
  for (let i = 0; i < lines.length; i++) {
    const raw = stripInlineComment(lines[i]).trim();
    const headerMatch = raw.match(/^grafcet\s+("([^"]+)")?\s*\{?/);
    if (headerMatch) {
      grafcetHeaderLine = i;
      model.title = headerMatch[2] ?? 'Untitled';
      inGrafcetBlock = true;
      blockDepth = raw.endsWith('{') ? 1 : 0;
      break;
    }
  }

  if (!inGrafcetBlock) {
    addError(0, 'Missing grafcet block. Start with: grafcet "Title" { ... }');
    return { model: null, errors };
  }

  // Second pass: parse body
  for (let i = grafcetHeaderLine + 1; i < lines.length; i++) {
    const raw = stripInlineComment(lines[i]);
    const trimmed = raw.trim();

    if (!trimmed) continue;

    // Track braces for block depth
    const openBraces = countOutsideQuotes(raw, '{');
    const closeBraces = countOutsideQuotes(raw, '}');

    // Closing a step block (only a step opened with `{` sits at depth ≥ 2)
    if (trimmed === '}' && currentStep && blockDepth >= 2) {
      blockDepth += openBraces - closeBraces;
      finalizeStep();
      continue;
    }

    blockDepth += openBraces - closeBraces;

    if (blockDepth <= 0 && trimmed === '}') {
      // End of grafcet block
      finalizeStep();
      grafcetClosed = true;
      break;
    }

    // Inside a step body (action lines)
    if (currentStep && blockDepth >= 2) {
      // `step S1 "Run"` with its `{` on the next line
      if (trimmed === '{') continue;
      const actionMatch = trimmed.match(/^action\s+"([^"]+)"/);
      if (actionMatch) {
        currentStep.actions.push(actionMatch[1]);
        continue;
      }
      if (!looksLikeDeclaration(trimmed)) {
        addError(i, `Unrecognized syntax inside step ${currentStep.id}: ${trimmed.slice(0, 60)}`);
        continue;
      }
      // A step/transition declaration inside a step body means the step's `{`
      // was never closed. Report it once, close the step, and parse this line
      // as a top-level declaration so one missing `}` yields one error.
      addError(currentStepLineNum, `Step ${currentStep.id} block is missing its closing }`);
      blockDepth -= 1;
      finalizeStep();
    }

    // ── VERBOSE STEP ─────────────────────────────────────
    // initial step S0 "Label" {
    // step S1 "Label" {
    const verboseStepMatch = trimmed.match(
      /^(initial\s+)?step\s+(\w+)(?:\s+"([^"]*)")?\s*\{?/
    );
    if (verboseStepMatch) {
      finalizeStep();
      const isInitial = !!verboseStepMatch[1];
      const id = verboseStepMatch[2];
      const label = verboseStepMatch[3] ?? id;
      currentStep = { id, label, initial: isInitial, actions: [] };
      currentStepLineNum = i;
      continue;
    }

    // ── VERBOSE TRANSITION ────────────────────────────────
    // transition T1 from S0 to S1 when "cond"
    const verboseTransMatch = trimmed.match(
      /^transition\s+(\w+)\s+from\s+(\[[\w,\s]+\]|\w+)\s+to\s+(\[[\w,\s]+\]|\w+)(.*)$/
    );
    if (verboseTransMatch) {
      finalizeStep();
      const id = verboseTransMatch[1];
      const from = parseIdList(verboseTransMatch[2]);
      const to = parseIdList(verboseTransMatch[3]);
      const cond = parseCondition(verboseTransMatch[4]);
      if ('error' in cond) addError(i, cond.error);
      else model.transitions.push({ id, from, to, condition: cond.condition, line: i + 1 });
      continue;
    }

    // ── COMPACT STEP ─────────────────────────────────────
    // initial S0: "Label" / "Action"
    // S1: "Label" / "Action1" / "Action2"
    const compactStepMatch = trimmed.match(
      /^(initial\s+)?(\w+)\s*:\s*"([^"]*)"(.*)/
    );
    if (compactStepMatch && !trimmed.match(/^T\d+\s*:|^\w+\s*:\s*\[?\w+\s*->/) ) {
      // Make sure it's not a transition line
      const possibleTransArrow = compactStepMatch[4] && compactStepMatch[4].includes('->');
      if (!possibleTransArrow) {
        finalizeStep();
        const isInitial = !!compactStepMatch[1];
        const id = compactStepMatch[2];
        const label = compactStepMatch[3];
        const rest = compactStepMatch[4];
        const actions: string[] = [];
        // Parse / "action" / "action" ...
        const actionParts = rest.match(/"([^"]*)"/g);
        if (actionParts) {
          actionParts.forEach(a => actions.push(unquote(a)));
        }
        if (stepIdSet.has(id)) {
          addError(i, `Duplicate step ID: ${id}`);
        } else {
          stepIdSet.add(id);
          model.steps.push({ id, label, initial: isInitial, actions });
        }
        continue;
      }
    }

    // ── COMPACT TRANSITION ────────────────────────────────
    // T1: S0 -> S1 when "cond"
    // T1: S0 -> [S1, S2] when "cond"
    // T1: [S1, S2] -> S3 when "cond"
    const compactTransMatch = trimmed.match(
      /^(\w+)\s*:\s*(\[[\w,\s]+\]|\w+)\s*->\s*(\[[\w,\s]+\]|\w+)(.*)$/
    );
    if (compactTransMatch) {
      finalizeStep();
      const id = compactTransMatch[1];
      const from = parseIdList(compactTransMatch[2]);
      const to = parseIdList(compactTransMatch[3]);
      const cond = parseCondition(compactTransMatch[4]);
      if ('error' in cond) addError(i, cond.error);
      else model.transitions.push({ id, from, to, condition: cond.condition, line: i + 1 });
      continue;
    }

    // ── BARE TRANSITION (no id prefix) ────────────────────
    // S0 -> S1 when "cond"
    const bareTransMatch = trimmed.match(
      /^(\[[\w,\s]+\]|\w+)\s*->\s*(\[[\w,\s]+\]|\w+)(.*)$/
    );
    if (bareTransMatch) {
      finalizeStep();
      const from = parseIdList(bareTransMatch[1]);
      const to = parseIdList(bareTransMatch[2]);
      const cond = parseCondition(bareTransMatch[3]);
      if ('error' in cond) addError(i, cond.error);
      else {
        const t = { id: '', from, to, condition: cond.condition, line: i + 1 };
        model.transitions.push(t);
        autoIdTransitions.push(t);
      }
      continue;
    }

    // ── action inline (inside verbose step, depth 1) ──────
    if (currentStep) {
      const actionMatch = trimmed.match(/^action\s+"([^"]+)"/);
      if (actionMatch) {
        currentStep.actions.push(actionMatch[1]);
        continue;
      }
    }

    // ── Unrecognized line ──────────────────────────────────
    if (trimmed !== '{' && trimmed !== '}') {
      addError(i, `Unrecognized syntax: ${trimmed.slice(0, 60)}`);
    }
  }

  if (currentStep && blockDepth >= 2) {
    addError(currentStepLineNum, `Step ${currentStep.id} block is missing its closing }`);
  }
  finalizeStep();

  if (!grafcetClosed) {
    addError(grafcetHeaderLine, `grafcet block opened on line ${grafcetHeaderLine + 1} is never closed: add a final }`);
  }

  // ── Transition IDs ────────────────────────────────────────
  const usedTransitionIds = new Set<string>();
  for (const t of model.transitions) {
    if (autoIdTransitions.includes(t)) continue;
    if (usedTransitionIds.has(t.id)) {
      errors.push({ line: t.line, message: `Duplicate transition ID: ${t.id}` });
    }
    usedTransitionIds.add(t.id);
  }
  let autoN = 1;
  for (const t of autoIdTransitions) {
    while (usedTransitionIds.has(`T${autoN}`)) autoN++;
    t.id = `T${autoN}`;
    usedTransitionIds.add(t.id);
  }

  // ── Validation ────────────────────────────────────────────
  for (const t of model.transitions) {
    for (const sid of [...t.from, ...t.to]) {
      if (!stepIdSet.has(sid)) {
        errors.push({ line: t.line, message: `Transition ${t.id}: references unknown step "${sid}"` });
      }
    }
  }

  if (model.steps.length === 0 && errors.length === 0) {
    addError(grafcetHeaderLine, 'No steps found in grafcet block.');
  }

  return {
    model: errors.length === 0 ? model : null,
    errors,
  };
}
