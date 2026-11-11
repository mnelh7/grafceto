/* canvas.jsx — PreviewCanvas: dotted-grid surface, pan + zoom (drag / wheel /
   buttons), fit-to-view, and a floating glyph toolbar. Wheel + drag stop
   propagation so they never reach the surrounding design-canvas. */

function PreviewCanvas({ layout, valid, fitSignal, children, compact, errorCount = 0 }) {
  const wrapRef = React.useRef(null);
  const [view, setView] = React.useState({ scale: 1, tx: 40, ty: 40 });
  const viewRef = React.useRef(view);
  viewRef.current = view;
  const drag = React.useRef(null);

  const size = () => {
    const el = wrapRef.current;
    return el ? { w: el.clientWidth, h: el.clientHeight } : { w: 800, h: 600 };
  };

  const fit = React.useCallback(() => {
    if (!layout) return;
    const { w, h } = size();
    const P = compact ? 36 : 64;
    const s = Math.min((w - P * 2) / layout.width, (h - P * 2) / layout.height, 1.6);
    const scale = Math.max(0.12, s);
    setView({ scale, tx: (w - layout.width * scale) / 2, ty: (h - layout.height * scale) / 2 });
  }, [layout, compact]);

  // fit on mount and whenever the parent bumps fitSignal (example load / structural change)
  React.useEffect(() => { const t = setTimeout(fit, 30); return () => clearTimeout(t); }, [fitSignal]);

  const zoomBy = (factor, cx, cy) => {
    setView((v) => {
      const ns = Math.max(0.12, Math.min(4, v.scale * factor));
      const k = ns / v.scale;
      const { w, h } = size();
      const px = cx == null ? w / 2 : cx, py = cy == null ? h / 2 : cy;
      return { scale: ns, tx: px - (px - v.tx) * k, ty: py - (py - v.ty) * k };
    });
  };

  const onWheel = (e) => {
    e.preventDefault(); e.stopPropagation();
    const r = wrapRef.current.getBoundingClientRect();
    zoomBy(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  };
  const onPointerDown = (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    e.stopPropagation();
    wrapRef.current.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ...viewRef.current };
    wrapRef.current.style.cursor = 'grabbing';
  };
  const onPointerMove = (e) => {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    setView({ scale: d.scale, tx: d.tx + (e.clientX - d.x), ty: d.ty + (e.clientY - d.y) });
  };
  const onPointerUp = (e) => {
    if (!drag.current) return;
    try { wrapRef.current.releasePointerCapture(e.pointerId); } catch (_) {}
    drag.current = null; wrapRef.current.style.cursor = '';
  };

  const Btn = ({ title, onClick, children: c }) => (
    <button className="cv-btn" title={title} onClick={(e) => { e.stopPropagation(); onClick(); }}>{c}</button>
  );

  return (
    <div className="cv-wrap" ref={wrapRef}
      onWheel={onWheel} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <div className="cv-grid" />
      <svg className="cv-svg" width="100%" height="100%">
        <g transform={`translate(${view.tx} ${view.ty}) scale(${view.scale})`}
          style={{ opacity: valid ? 1 : 0.28, transition: 'opacity .2s' }}>
          {layout && <GrafcetContent layout={layout} />}
        </g>
      </svg>

      {!valid && (
        <div className="cv-err" role="status">
          <span className="cv-err-key">PARSE ERROR</span>
          <div className="cv-err-msg">
            Diagram paused — fix {errorCount > 0 ? `${errorCount} ${errorCount === 1 ? 'error' : 'errors'}` : 'the errors'} in the source to re-render.
            {layout ? ' The last valid diagram is shown dimmed behind.' : ''}
          </div>
        </div>
      )}

      {children}

      <div className="cv-toolbar" onPointerDown={(e) => e.stopPropagation()}>
        <Btn title="Zoom in (scroll up)" onClick={() => zoomBy(1.2)}>
          <svg viewBox="0 0 16 16"><path d="M8 3.5v9M3.5 8h9" /></svg>
        </Btn>
        <Btn title="Zoom out (scroll down)" onClick={() => zoomBy(1 / 1.2)}>
          <svg viewBox="0 0 16 16"><path d="M3.5 8h9" /></svg>
        </Btn>
        <span className="cv-zoom">{Math.round(view.scale * 100)}%</span>
        <span className="cv-sep" />
        <Btn title="Fit view (⌘↵)" onClick={fit}>
          <svg viewBox="0 0 16 16"><path d="M2 5.5v-3h3M14 5.5v-3h-3M2 10.5v3h3M14 10.5v3h-3" /></svg>
        </Btn>
        <Btn title="Reset" onClick={() => setView({ scale: 1, tx: 40, ty: 40 })}>
          <svg viewBox="0 0 16 16"><path d="M3 8a5 5 0 1 1 1.6 3.7M3 12V8h4" /></svg>
        </Btn>
      </div>
    </div>
  );
}

Object.assign(window, { PreviewCanvas });
