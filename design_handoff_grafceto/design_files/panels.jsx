/* panels.jsx — content behind the Studio editor tabs:
   ExamplesPanel (gallery with live mini-diagram thumbnails),
   SyntaxPanel (DSL cheat-sheet), ConfigPanel (working per-document settings).
   All styling in panels.css. */

/* ── mini rendered grafcet (uses the real engine + renderer) ───────── */
function MiniGrafcet({ code }) {
  const lay = React.useMemo(() => {
    try {
      const p = window.Grafceto.parse(code);
      if (!p.ok) return null;
      return window.Grafceto.layout(p);
    } catch (e) { return null; }
  }, [code]);
  if (!lay) return null;
  const pad = 24;
  return (
    <svg className="xp-thumb-svg"
      viewBox={`${-pad} ${-pad} ${lay.width + pad * 2} ${lay.height + pad * 2}`}
      preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <GrafcetContent layout={lay} />
    </svg>
  );
}

/* ── Examples tab ──────────────────────────────────────────────────── */
function ExamplesPanel({ currentCode, onPick }) {
  const examples = window.GRAFCETO_EXAMPLES;
  return (
    <div className="panel">
      <p className="panel-intro">Load a starting point. Your current source is replaced — copy it first if you want to keep it.</p>
      <div className="xp-list">
        {examples.map((e) => {
          const p = window.Grafceto.parse(e.code);
          const active = currentCode === e.code;
          return (
            <button key={e.id} className={active ? 'xp-card xp-active' : 'xp-card'} onClick={() => onPick(e)}>
              <div className="xp-thumb"><MiniGrafcet code={e.code} /></div>
              <div className="xp-meta">
                <span className="xp-name">{e.name}</span>
                <span className="xp-blurb">{e.blurb}</span>
                <span className="xp-stats">{p.steps.length} steps · {p.transitions.length} transitions{active ? ' · loaded' : ''}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Syntax tab — DSL cheat-sheet ──────────────────────────────────── */
function SynBlock({ title, code, note }) {
  return (
    <div className="syn-block">
      <div className="syn-title">{title}</div>
      <pre className="syn-code ed-light" dangerouslySetInnerHTML={{ __html: highlightDSL(code) }}></pre>
      {note && <div className="syn-note">{note}</div>}
    </div>
  );
}

function SyntaxPanel() {
  return (
    <div className="panel">
      <p className="panel-intro">The whole language on one page. Verbose and compact forms are interchangeable.</p>

      <SynBlock title="Document"
        code={`grafcet "Hand Dryer" {\n  // everything lives inside\n}`}
        note="One block per file. The quoted title becomes the diagram title." />

      <SynBlock title="Steps"
        code={`initial step S0 "Idle" {\n  action "Wait for hands"\n}\n\nS1: "Drying" / "M1 := ON"`}
        note={'Verbose form takes an action block; compact form puts one action after "/". Mark exactly one step initial.'} />

      <SynBlock title="Transitions"
        code={`transition T1 from S0 to S1 when "B1 = 1"\n\nT2: S1 -> S0 when "T15 done"`}
        note="A transition fires when its condition is true and every source step is active." />

      <SynBlock title="Parallel branches"
        code={`T1: S0 -> [S1, S2] when "Start"\nT2: [S1, S2] -> S3 when "Both OK"`}
        note="Brackets diverge to (or converge from) several simultaneous steps — the double-bar pattern." />

      <SynBlock title="Comments"
        code={`// notes run to the end of the line`} />
    </div>
  );
}

/* ── Config tab — working per-document settings ────────────────────── */
function CfgRadio({ value, options, onChange }) {
  return (
    <div className="cfg-seg" role="radiogroup">
      {options.map((o) => (
        <button key={o.v} role="radio" aria-checked={value === o.v}
          className={value === o.v ? 'cfg-seg-btn cfg-seg-on' : 'cfg-seg-btn'}
          onClick={() => onChange(o.v)}>{o.label}</button>
      ))}
    </div>
  );
}

function CfgToggle({ value, onChange }) {
  return (
    <button className={value ? 'cfg-toggle cfg-toggle-on' : 'cfg-toggle'}
      role="switch" aria-checked={value} onClick={() => onChange(!value)}>
      <span className="cfg-knob"></span>
    </button>
  );
}

function CfgRow({ label, hint, children }) {
  return (
    <div className="cfg-row">
      <div className="cfg-row-text">
        <span className="cfg-label">{label}</span>
        {hint && <span className="cfg-hint">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function ConfigPanel({ cfg, upCfg, filename }) {
  return (
    <div className="panel">
      <div className="cfg-group">
        <div className="cfg-group-title">Editor</div>
        <CfgRow label="Theme">
          <CfgRadio value={cfg.edTheme} onChange={(v) => upCfg('edTheme', v)}
            options={[{ v: 'light', label: 'Light' }, { v: 'ink', label: 'Ink' }]} />
        </CfgRow>
        <CfgRow label="Text size" hint="Auto follows the density setting">
          <CfgRadio value={cfg.edSize} onChange={(v) => upCfg('edSize', v)}
            options={[{ v: 'auto', label: 'Auto' }, { v: 'sm', label: 'S' }, { v: 'md', label: 'M' }, { v: 'lg', label: 'L' }]} />
        </CfgRow>
      </div>

      <div className="cfg-group">
        <div className="cfg-group-title">Diagram</div>
        <CfgRow label="Step labels" hint={'"Idle", "Drying" beside each step'}>
          <CfgToggle value={cfg.slabels} onChange={(v) => upCfg('slabels', v)} />
        </CfgRow>
        <CfgRow label="Transition names" hint="T1, T2 beside each bar">
          <CfgToggle value={cfg.tlabels} onChange={(v) => upCfg('tlabels', v)} />
        </CfgRow>
        <CfgRow label="Conditions" hint="Guard text after each bar">
          <CfgToggle value={cfg.conds} onChange={(v) => upCfg('conds', v)} />
        </CfgRow>
      </div>

      <div className="cfg-group">
        <div className="cfg-group-title">Export</div>
        <CfgRow label="SVG background">
          <CfgRadio value={cfg.exportBg} onChange={(v) => upCfg('exportBg', v)}
            options={[{ v: 'white', label: 'White' }, { v: 'transparent', label: 'Transparent' }]} />
        </CfgRow>
        <div className="cfg-file">Saves as <code>{filename}</code></div>
      </div>
    </div>
  );
}

Object.assign(window, { ExamplesPanel, SyntaxPanel, ConfigPanel, MiniGrafcet });
