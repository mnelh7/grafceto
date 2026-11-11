/* handoff.jsx — dev-handoff artboards: ComponentSheet (every control in every
   state) and TokensBoard (live design-token values). Both read the same
   CSS custom properties the app uses, so Tweaks restyle them live. */

// Deliberately broken source for the error-state artboard.
window.GRAFCETO_BROKEN = `grafcet "Conveyor (broken)" {
  initial S0: "Stopped" / "M1 := OFF"
  T1: S0 -> S9 when "Start AND GuardClosed"
  S1 "Running"
  T2: S1 -> S0 when
}`;

/* ── small spec primitives ─────────────────────────────────────────── */
function SpecCell({ label, note, span, children }) {
  return (
    <div className={span ? 'spec-cell spec-span' : 'spec-cell'}>
      <div className="spec-label">{label}</div>
      <div className="spec-content">{children}</div>
      {note && <div className="spec-note">{note}</div>}
    </div>
  );
}

function StateTag({ children }) {
  return <span className="spec-tag">{children}</span>;
}

/* ── D · Component sheet ───────────────────────────────────────────── */
function ComponentSheet() {
  const noop = () => {};
  const sample = 'T1: S0 -> S1 when "B1 = 1" // sensor';
  return (
    <div className="spec-board">
      <header className="spec-head">
        <div className="spec-title">Component sheet</div>
        <div className="spec-sub">Every control, every state. Hover / active / focus / disabled are rendered statically via <code>.demo-*</code> classes that mirror the real CSS.</div>
      </header>

      <div className="spec-grid">
        <SpecCell label="Button — light" note="Focus ring: 2px accent outline, 2px offset (:focus-visible).">
          <div className="spec-row">
            <span className="spec-item"><button className="btn">Export SVG</button><StateTag>default</StateTag></span>
            <span className="spec-item"><button className="btn demo-hover">Export SVG</button><StateTag>hover</StateTag></span>
            <span className="spec-item"><button className="btn demo-active">Export SVG</button><StateTag>active</StateTag></span>
          </div>
          <div className="spec-row">
            <span className="spec-item"><button className="btn demo-focus">Export SVG</button><StateTag>focus</StateTag></span>
            <span className="spec-item"><button className="btn" disabled>Export SVG</button><StateTag>disabled</StateTag></span>
            <span className="spec-item">
              <button className="btn">Examples<svg className="btn-caret" viewBox="0 0 10 10"><path d="M2 4l3 3 3-3"></path></svg></button>
              <StateTag>with caret</StateTag>
            </span>
          </div>
        </SpecCell>

        <SpecCell label="Button — ink (focus rail)" note="Same geometry; translucent fills on --ink-bg.">
          <div className="spec-inkbed">
            <div className="spec-row">
              <span className="spec-item"><button className="btn ink">Copy code</button><StateTag>default</StateTag></span>
              <span className="spec-item"><button className="btn ink demo-hover">Copy code</button><StateTag>hover</StateTag></span>
              <span className="spec-item"><button className="btn ink" disabled>Copy code</button><StateTag>disabled</StateTag></span>
            </div>
          </div>
        </SpecCell>

        <SpecCell label="Icon button" note="29×29px hit target; theme toggle in the studio header.">
          <div className="spec-row">
            <span className="spec-item">
              <button className="btn btn-icon"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 9.6A5.4 5.4 0 0 1 6.4 2.8a5.4 5.4 0 1 0 6.8 6.8z"></path></svg></button>
              <StateTag>default</StateTag>
            </span>
            <span className="spec-item">
              <button className="btn btn-icon demo-hover"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 9.6A5.4 5.4 0 0 1 6.4 2.8a5.4 5.4 0 1 0 6.8 6.8z"></path></svg></button>
              <StateTag>hover</StateTag>
            </span>
          </div>
        </SpecCell>

        <SpecCell label="Tabs" note="Active: 600 weight + 2px accent underline.">
          <div className="pane-tabs spec-tabs">
            <span className="tab tab-active">Code</span>
            <span className="tab demo-hover">Config</span>
            <span className="tab">Examples</span>
          </div>
        </SpecCell>

        <SpecCell label="Examples menu — open" note="Second item shows hover (accent-soft fill).">
          <div className="spec-static">
            <div className="menu-pop">
              <button className="menu-item" onClick={noop}>
                <span className="menu-item-name">Electric Hand Dryer</span>
                <span className="menu-item-blurb">Blower runs 15 seconds after the sensor detects hands.</span>
              </button>
              <button className="menu-item demo-hover" onClick={noop}>
                <span className="menu-item-name">Conveyor</span>
                <span className="menu-item-blurb">Guarded motor — starts on demand, stops on command.</span>
              </button>
            </div>
          </div>
        </SpecCell>

        <SpecCell label="Editor status bar" note="Bottom of the editor pane; dot gets a soft halo.">
          <div className="spec-stack">
            <div className="ed-status is-ok spec-status"><span className="ed-status-row"><span className="ed-dot"></span> Parsed successfully</span></div>
            <div className="ed-status is-err spec-status"><span className="ed-status-row"><span className="ed-dot"></span> 3 errors</span></div>
          </div>
        </SpecCell>

        <SpecCell label="Error list row" note="Click jumps to + selects the line. Second row: hover.">
          <div className="spec-stack spec-errlist">
            <button className="ed-err" onClick={noop}>
              <span className="ed-err-line">line 4</span>
              <span className="ed-err-msg">Couldn't parse this line. Try a step (S0: "label") or transition.</span>
            </button>
            <button className="ed-err demo-hover" onClick={noop}>
              <span className="ed-err-line">line 3</span>
              <span className="ed-err-msg">Transition T1 references unknown step "S9".</span>
            </button>
          </div>
        </SpecCell>

        <SpecCell label="Canvas toolbar" note="Blurred paper, floats top-right of the preview.">
          <div className="cv-toolbar spec-toolbar">
            <button className="cv-btn"><svg viewBox="0 0 16 16"><path d="M8 3.5v9M3.5 8h9"></path></svg></button>
            <button className="cv-btn demo-hover"><svg viewBox="0 0 16 16"><path d="M3.5 8h9"></path></svg></button>
            <span className="cv-zoom">100%</span>
            <span className="cv-sep"></span>
            <button className="cv-btn"><svg viewBox="0 0 16 16"><path d="M2 5.5v-3h3M14 5.5v-3h-3M2 10.5v3h3M14 10.5v3h-3"></path></svg></button>
          </div>
        </SpecCell>

        <SpecCell label="Help card" note="Bottom-left of canvas; announces the loaded example.">
          <div className="spec-static-help">
            <div className="helpcard spec-helpcard">
              <div className="helpcard-key">EXAMPLE</div>
              <div className="helpcard-body"><strong>Conveyor</strong> — a guarded motor that starts on demand.</div>
              <button className="helpcard-hide" onClick={noop}>Hide</button>
            </div>
          </div>
        </SpecCell>

        <SpecCell label="Brand lockups" note="Sans (studio) · serif (focus) · version badge.">
          <div className="spec-stack">
            <Brand />
            <Brand serif />
          </div>
        </SpecCell>

        <SpecCell label="Syntax tokens — light" span>
          <div className="ed ed-light spec-ed">
            <pre className="ed-hl spec-pre" dangerouslySetInnerHTML={{ __html: highlightDSL(sample) }}></pre>
          </div>
        </SpecCell>

        <SpecCell label="Syntax tokens — ink" span>
          <div className="ed ed-ink spec-ed">
            <pre className="ed-hl spec-pre" dangerouslySetInnerHTML={{ __html: highlightDSL(sample) }}></pre>
          </div>
        </SpecCell>
      </div>
    </div>
  );
}

/* ── E · Tokens board ──────────────────────────────────────────────── */
const TOKEN_GROUPS = [
  { title: 'Surface', tokens: ['--paper', '--paper-2', '--paper-3'] },
  { title: 'Text', tokens: ['--ink', '--ink-2', '--ink-3'] },
  { title: 'Lines & accent', tokens: ['--line', '--line-2', '--accent', '--accent-soft'] },
  { title: 'Ink editor', tokens: ['--ink-bg', '--ink-fg', '--ink-fg-2', '--ink-line'] },
  { title: 'Diagram', tokens: ['--gf-stroke', '--gf-accent'] },
];

const MISC_TOKENS = ['--gf-step-radius', '--dot', '--ed-size', '--ed-lh', '--t-title', '--t-brand', '--t-body'];

function readTokens() {
  const cs = getComputedStyle(document.documentElement);
  const out = {};
  TOKEN_GROUPS.forEach((g) => g.tokens.forEach((t) => { out[t] = cs.getPropertyValue(t).trim(); }));
  MISC_TOKENS.forEach((t) => { out[t] = cs.getPropertyValue(t).trim(); });
  return out;
}

function TokensBoard({ stamp, density }) {
  const [vals, setVals] = React.useState(readTokens);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setVals(readTokens()));
    return () => cancelAnimationFrame(id);
  }, [stamp]);

  const Swatch = ({ token }) => (
    <div className="tok-row">
      <span className="tok-chip" style={{ background: `var(${token})` }}></span>
      <span className="tok-name">{token}</span>
      <span className="tok-val">{vals[token]}</span>
    </div>
  );

  return (
    <div className="spec-board">
      <header className="spec-head">
        <div className="spec-title">Design tokens</div>
        <div className="spec-sub">
          Live values — the Tweaks panel writes into these custom properties, so this sheet always matches the mockups.
          Current density: <code>{density}</code>.
        </div>
      </header>

      <div className="tok-cols">
        <div className="tok-col">
          {TOKEN_GROUPS.map((g) => (
            <div className="tok-group" key={g.title}>
              <div className="spec-label">{g.title}</div>
              {g.tokens.map((t) => <Swatch token={t} key={t} />)}
            </div>
          ))}
        </div>

        <div className="tok-col">
          <div className="tok-group">
            <div className="spec-label">Type scale · density: {density}</div>
            <div className="type-row">
              <span className="type-sample" style={{ fontFamily: 'var(--font-head)', fontSize: 'var(--t-title)', fontWeight: 600 }}>Stage title</span>
              <span className="tok-name">--t-title</span><span className="tok-val">{vals['--t-title']}</span>
            </div>
            <div className="type-row">
              <span className="type-sample" style={{ fontFamily: 'var(--font-head)', fontSize: 'var(--t-brand)', fontWeight: 500 }}>Grafceto</span>
              <span className="tok-name">--t-brand</span><span className="tok-val">{vals['--t-brand']}</span>
            </div>
            <div className="type-row">
              <span className="type-sample" style={{ fontSize: 'var(--t-body)', fontWeight: 500 }}>Buttons & menus</span>
              <span className="tok-name">--t-body</span><span className="tok-val">{vals['--t-body']}</span>
            </div>
            <div className="type-row">
              <span className="type-sample" style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--ed-size)' }}>step S1 "Drying"</span>
              <span className="tok-name">--ed-size</span><span className="tok-val">{vals['--ed-size']} / lh {vals['--ed-lh']}</span>
            </div>
          </div>

          <div className="tok-group">
            <div className="spec-label">Families</div>
            <div className="type-row"><span className="type-sample" style={{ fontFamily: 'var(--font-sans)', fontSize: 15 }}>Hanken Grotesk — UI chrome</span><span className="tok-name">--font-sans</span></div>
            <div className="type-row"><span className="type-sample" style={{ fontFamily: 'var(--font-serif)', fontSize: 15 }}>Newsreader — headings (focus)</span><span className="tok-name">--font-serif</span></div>
            <div className="type-row"><span className="type-sample" style={{ fontFamily: 'var(--font-mono)', fontSize: 13.5 }}>IBM Plex Mono — code, labels</span><span className="tok-name">--font-mono</span></div>
          </div>

          <div className="tok-group">
            <div className="spec-label">Geometry & misc</div>
            <div className="tok-row"><span className="tok-chip tok-chip-radius" style={{ borderRadius: 'var(--gf-step-radius)' }}></span><span className="tok-name">--gf-step-radius</span><span className="tok-val">{vals['--gf-step-radius']}</span></div>
            <div className="tok-row"><span className="tok-chip" style={{ backgroundImage: 'radial-gradient(var(--dot) 1.1px, transparent 1.1px)', backgroundSize: '7px 7px', backgroundColor: 'var(--paper)' }}></span><span className="tok-name">--dot</span><span className="tok-val">{vals['--dot'] === 'transparent' ? 'transparent (grid off)' : vals['--dot']}</span></div>
            <div className="tok-row"><span className="tok-chip" style={{ background: 'var(--paper)', borderRadius: 8 }}></span><span className="tok-name">button radius</span><span className="tok-val">8px · height 29px</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ComponentSheet, TokensBoard });
