/* Diagram.jsx — renders a Grafceto layout ({width,height,prims}) as SVG.
   GrafcetContent renders the inner <g> (prims); GrafcetSVG wraps it in a
   standalone <svg> (used for export). Strokes/fills are driven by CSS vars
   so the Tweaks panel restyles every diagram live. */

function GrafcetContent({ layout }) {
  const els = [];
  layout.prims.forEach((p, i) => {
    const k = i;
    if (p.t === 'line') {
      els.push(<line key={k} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2}
        className="gf-stroke" strokeWidth={p.w || 1.7} strokeLinecap="round" />);
    } else if (p.t === 'step') {
      els.push(
        <g key={k}>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} className="gf-step" />
          {p.initial && (
            <rect x={p.x + 4} y={p.y + 4} width={p.w - 8} height={p.h - 8}
              className="gf-step-inner" />
          )}
          <text x={p.x + p.w / 2} y={p.y + p.h / 2} className="gf-step-id"
            textAnchor="middle" dominantBaseline="central">{p.id}</text>
        </g>
      );
    } else if (p.t === 'action') {
      els.push(
        <g key={k}>
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="3" className="gf-action" />
          <text x={p.x + 11} y={p.y + p.h / 2} className="gf-action-label"
            textAnchor="start" dominantBaseline="central">{p.label}</text>
        </g>
      );
    } else if (p.t === 'slabel') {
      els.push(<text key={k} x={p.x} y={p.y} className="gf-slabel"
        textAnchor="end" dominantBaseline="central">{p.text}</text>);
    } else if (p.t === 'tlabel') {
      els.push(<text key={k} x={p.x} y={p.y} className="gf-tlabel"
        textAnchor="end" dominantBaseline="central">{p.text}</text>);
    } else if (p.t === 'condition') {
      els.push(<text key={k} x={p.x} y={p.y} className="gf-cond"
        textAnchor="start" dominantBaseline="central">{p.text}</text>);
    } else if (p.t === 'arrow') {
      els.push(<path key={k} className="gf-arrow"
        d={`M${p.x - 5} ${p.y - 8} L${p.x} ${p.y} L${p.x + 5} ${p.y - 8}`} />);
    }
  });
  return <g>{els}</g>;
}

// Build a fully standalone SVG string (inline styles) for export/copy.
function grafcetSvgString(layout, title, bg = 'white') {
  const s = [];
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const css = getComputedStyle(document.documentElement);
  const stroke = (css.getPropertyValue('--gf-stroke') || '#26211b').trim();
  const accent = (css.getPropertyValue('--gf-accent') || '#c96442').trim();
  const radius = parseFloat((css.getPropertyValue('--gf-step-radius') || '2').trim()) || 0;
  const mono = "'IBM Plex Mono', ui-monospace, monospace";
  layout.prims.forEach((p) => {
    if (p.t === 'line') s.push(`<line x1="${p.x1}" y1="${p.y1}" x2="${p.x2}" y2="${p.y2}" stroke="${stroke}" stroke-width="${p.w || 1.7}" stroke-linecap="round"/>`);
    else if (p.t === 'step') {
      s.push(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${radius}" fill="#fff" stroke="${stroke}" stroke-width="2"/>`);
      if (p.initial) s.push(`<rect x="${p.x + 4}" y="${p.y + 4}" width="${p.w - 8}" height="${p.h - 8}" rx="${radius}" fill="none" stroke="${stroke}" stroke-width="1.6"/>`);
      s.push(`<text x="${p.x + p.w / 2}" y="${p.y + p.h / 2}" font-family="${mono}" font-size="17" font-weight="600" fill="${stroke}" text-anchor="middle" dominant-baseline="central">${esc(p.id)}</text>`);
    } else if (p.t === 'action') {
      s.push(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="3" fill="#fff" stroke="${stroke}" stroke-width="1.6"/>`);
      s.push(`<text x="${p.x + 11}" y="${p.y + p.h / 2}" font-family="${mono}" font-size="12.5" fill="${stroke}" text-anchor="start" dominant-baseline="central">${esc(p.label)}</text>`);
    } else if (p.t === 'slabel') s.push(`<text x="${p.x}" y="${p.y}" font-family="'Hanken Grotesk',sans-serif" font-size="13.5" fill="${stroke}" text-anchor="end" dominant-baseline="central">${esc(p.text)}</text>`);
    else if (p.t === 'tlabel') s.push(`<text x="${p.x}" y="${p.y}" font-family="${mono}" font-size="12.5" font-weight="600" fill="${accent}" text-anchor="end" dominant-baseline="central">${esc(p.text)}</text>`);
    else if (p.t === 'condition') s.push(`<text x="${p.x}" y="${p.y}" font-family="${mono}" font-size="13" fill="${stroke}" text-anchor="start" dominant-baseline="central">${esc(p.text)}</text>`);
    else if (p.t === 'arrow') s.push(`<path d="M${p.x - 5} ${p.y - 8} L${p.x} ${p.y} L${p.x + 5} ${p.y - 8}" fill="none" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(layout.width)}" height="${Math.ceil(layout.height)}" viewBox="0 0 ${layout.width} ${layout.height}">${bg === 'transparent' ? '' : '<rect width="100%" height="100%" fill="#ffffff"/>'}${s.join('')}</svg>`;
}

Object.assign(window, { GrafcetContent, grafcetSvgString });
