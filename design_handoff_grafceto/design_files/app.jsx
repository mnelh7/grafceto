/* app.jsx — GrafcetApp shell. One component, two chrome arrangements:
   layout="studio" (classic split pane) and layout="focus" (editorial, ink
   editor + hero diagram). Reuses CodeEditor + PreviewCanvas. */

const EXAMPLES = window.GRAFCETO_EXAMPLES;

function useGrafcet(code) {
  const parsed = React.useMemo(() => window.Grafceto.parse(code), [code]);
  const lay = React.useMemo(() => {
    try { return window.Grafceto.layout(parsed); } catch (e) { return null; }
  }, [parsed]);
  return { parsed, lay };
}

function ExamplesMenu({ onPick, variant }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!open) return;
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', off, true);
    return () => document.removeEventListener('pointerdown', off, true);
  }, [open]);
  return (
    <div className="menu" ref={ref}>
      <button className={`btn ${variant || ''}`} onClick={() => setOpen((o) => !o)}>
        Examples
        <svg className="btn-caret" viewBox="0 0 10 10"><path d="M2 4l3 3 3-3" /></svg>
      </button>
      {open && (
        <div className="menu-pop">
          {EXAMPLES.map((e) => (
            <button key={e.id} className="menu-item" onClick={() => { onPick(e); setOpen(false); }}>
              <span className="menu-item-name">{e.name}</span>
              <span className="menu-item-blurb">{e.blurb}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function HelpCard({ info, onHide }) {
  if (!info) return null;
  return (
    <div className="helpcard">
      <div className="helpcard-key">EXAMPLE</div>
      <div className="helpcard-body">
        <strong>{info.name}</strong> — {info.blurb}
      </div>
      <button className="helpcard-hide" onClick={onHide}>Hide</button>
    </div>
  );
}

function Brand({ serif, badge = true }) {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 22 22"><rect x="3" y="3" width="16" height="16" rx="2" /><rect x="6.5" y="6.5" width="9" height="9" rx="1" /><line x1="11" y1="19" x2="11" y2="22" /></svg>
      </span>
      <span className={serif ? 'brand-name brand-name-serif' : 'brand-name'}>Grafceto</span>
      {badge && <span className="brand-badge">v0.1.0</span>}
    </div>
  );
}

function GrafcetApp({ layout = 'studio', initialExample = 'dryer', initialCode = null }) {
  const first = EXAMPLES.find((e) => e.id === initialExample) || EXAMPLES[0];
  const [code, setCode] = React.useState(initialCode != null ? initialCode : first.code);
  const [help, setHelp] = React.useState(initialCode != null ? null : { name: first.name, blurb: first.blurb });
  const [fitSignal, setFitSignal] = React.useState(0);
  const [copied, setCopied] = React.useState(false);
  const [tab, setTab] = React.useState('code');
  const [cfg, setCfg] = React.useState({
    edTheme: 'light', edSize: 'auto',
    slabels: true, tlabels: true, conds: true,
    exportBg: 'white',
  });
  const upCfg = (k, v) => setCfg((c) => ({ ...c, [k]: v }));
  const edDark = cfg.edTheme === 'ink';
  const { parsed, lay } = useGrafcet(code);
  const rootRef = React.useRef(null);

  // Re-fit when the diagram's structure changes (example load, step/edge count).
  const structKey = parsed.steps.map((s) => s.id).join(',') + '|' +
    parsed.transitions.map((t) => t.from + '>' + t.to).join(',');
  React.useEffect(() => { setFitSignal((n) => n + 1); }, [structKey]);

  const loadExample = (e) => { setCode(e.code); setHelp({ name: e.name, blurb: e.blurb }); };

  const copyCode = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true); setTimeout(() => setCopied(false), 1400);
    }).catch(() => {});
  };
  const filename = (parsed.title || 'grafcet').replace(/[^\w]+/g, '-').toLowerCase() + '.svg';
  const exportSVG = () => {
    const svg = window.grafcetSvgString(lay, parsed.title, cfg.exportBg);
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 800);
  };

  const onKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); exportSVG(); }
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); setFitSignal((n) => n + 1); }
  };

  const actions = (variant) => (
    <React.Fragment>
      <ExamplesMenu onPick={loadExample} variant={variant} />
      <button className={`btn ${variant || ''}`} onClick={copyCode}>{copied ? 'Copied' : 'Copy code'}</button>
      <button className={`btn ${variant || ''}`} onClick={exportSVG}>Export SVG</button>
    </React.Fragment>
  );

  // ── STUDIO — classic split pane ──
  if (layout === 'studio') {
    const sizeMap = { sm: '11px', md: '12.5px', lg: '14px' };
    const gfClass =
      (cfg.slabels ? '' : ' gf-noslabels') +
      (cfg.tlabels ? '' : ' gf-notlabels') +
      (cfg.conds ? '' : ' gf-noconds');
    const rootStyle = cfg.edSize !== 'auto' ? { '--ed-size': sizeMap[cfg.edSize] } : undefined;
    const TABS = [['code', 'Code'], ['examples', 'Examples'], ['syntax', 'Syntax'], ['config', 'Config']];
    return (
      <div className={'app app-studio' + gfClass} style={rootStyle} ref={rootRef} onKeyDown={onKeyDown}>
        <header className="hdr">
          <Brand />
          <nav className="hdr-actions">
            <button
              className="btn btn-icon"
              onClick={() => upCfg('edTheme', edDark ? 'light' : 'ink')}
              title={edDark ? 'Switch editor to light' : 'Switch editor to dark'}
              aria-label={edDark ? 'Switch editor to light' : 'Switch editor to dark'}
            >
              {edDark ? (
                <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.4" /><g strokeLinecap="round"><line x1="8" y1="1" x2="8" y2="2.6" /><line x1="8" y1="13.4" x2="8" y2="15" /><line x1="1" y1="8" x2="2.6" y2="8" /><line x1="13.4" y1="8" x2="15" y2="8" /><line x1="3.05" y1="3.05" x2="4.2" y2="4.2" /><line x1="11.8" y1="11.8" x2="12.95" y2="12.95" /><line x1="3.05" y1="12.95" x2="4.2" y2="11.8" /><line x1="11.8" y1="4.2" x2="12.95" y2="3.05" /></g></svg>
              ) : (
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 9.6A5.4 5.4 0 0 1 6.4 2.8a5.4 5.4 0 1 0 6.8 6.8z" /></svg>
              )}
            </button>
            {actions('')}
          </nav>
        </header>
        <div className="split">
          <section className="pane-editor">
            <div className="pane-tabs" role="tablist">
              {TABS.map(([id, name]) => (
                <button key={id} role="tab" aria-selected={tab === id}
                  className={tab === id ? 'tab tab-active' : 'tab'}
                  onClick={() => setTab(id)}>{name}</button>
              ))}
            </div>
            {tab === 'code' && (
              <CodeEditor value={code} onChange={setCode} errors={parsed.errors} theme={edDark ? 'ink' : 'light'} />
            )}
            {tab === 'examples' && (
              <ExamplesPanel currentCode={code} onPick={(e) => { loadExample(e); setTab('code'); }} />
            )}
            {tab === 'syntax' && <SyntaxPanel />}
            {tab === 'config' && <ConfigPanel cfg={cfg} upCfg={upCfg} filename={filename} />}
          </section>
          <section className="pane-preview">
            <PreviewCanvas layout={lay} valid={parsed.ok} fitSignal={fitSignal} errorCount={parsed.errors.length}>
              <HelpCard info={help} onHide={() => setHelp(null)} />
            </PreviewCanvas>
          </section>
        </div>
      </div>
    );
  }

  // ── FOCUS — editorial, ink editor + hero diagram ──
  return (
    <div className="app app-focus" ref={rootRef} onKeyDown={onKeyDown}>
      <aside className="rail">
        <div className="rail-top">
          <Brand serif />
        </div>
        <div className="rail-label">SOURCE</div>
        <CodeEditor value={code} onChange={setCode} errors={parsed.errors} theme="ink" />
        <div className="rail-actions">{actions('ink')}</div>
      </aside>
      <main className="stage">
        <div className="stage-head">
          <div className="stage-title">{parsed.title || 'Untitled grafcet'}</div>
          <div className="stage-meta">
            {parsed.steps.length} steps · {parsed.transitions.length} transitions
          </div>
        </div>
        <div className="stage-canvas">
          <PreviewCanvas layout={lay} valid={parsed.ok} fitSignal={fitSignal} compact errorCount={parsed.errors.length}>
            <HelpCard info={help} onHide={() => setHelp(null)} />
          </PreviewCanvas>
        </div>
      </main>
    </div>
  );
}

Object.assign(window, { GrafcetApp });
