/* editor.jsx — lightweight DSL code editor: line-number gutter, a syntax-
   highlight layer behind a transparent textarea, and a clickable error list.
   Two skins via `theme` ("light" | "ink"), styled in the host CSS. */

// Tokenize one chunk of source into highlighted HTML (newlines preserved).
function highlightDSL(src) {
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // ordered alternation; each match gets wrapped in a token span
  const re = /(\/\/[^\n]*)|("(?:[^"\\]|\\.)*")|(\b(?:grafcet|initial|step|transition|action|from|to|when)\b)|(->)|([{}\[\]:\/])|(\b[A-Za-z_]\w*\b)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    last = re.lastIndex;
    if (m[1]) out += `<span class="tok-com">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="tok-str">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="tok-kw">${esc(m[3])}</span>`;
    else if (m[4]) out += `<span class="tok-arrow">${esc(m[4])}</span>`;
    else if (m[5]) out += `<span class="tok-punct">${esc(m[5])}</span>`;
    else if (m[6]) out += `<span class="tok-id">${esc(m[6])}</span>`;
  }
  out += esc(src.slice(last));
  return out + '\n'; // trailing newline keeps last line height stable
}

function CodeEditor({ value, onChange, errors = [], theme = 'light' }) {
  const taRef = React.useRef(null);
  const preRef = React.useRef(null);
  const gutRef = React.useRef(null);
  const lines = value.split('\n');
  const errorLines = new Set(errors.map((e) => e.line));

  const syncScroll = () => {
    const ta = taRef.current;
    if (preRef.current) { preRef.current.scrollTop = ta.scrollTop; preRef.current.scrollLeft = ta.scrollLeft; }
    if (gutRef.current) gutRef.current.scrollTop = ta.scrollTop;
  };

  // Tab inserts two spaces instead of leaving the field.
  const onKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.target, s = ta.selectionStart, en = ta.selectionEnd;
      const next = value.slice(0, s) + '  ' + value.slice(en);
      onChange(next);
      requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 2; });
    }
  };

  const jumpToLine = (ln) => {
    const ta = taRef.current; if (!ta) return;
    const arr = value.split('\n');
    let pos = 0; for (let i = 0; i < ln - 1 && i < arr.length; i++) pos += arr[i].length + 1;
    ta.focus();
    ta.selectionStart = pos; ta.selectionEnd = pos + (arr[ln - 1] || '').length;
    syncScroll();
  };

  return (
    <div className={`ed ed-${theme}`}>
      <div className="ed-body">
        <div className="ed-gutter" ref={gutRef}>
          {lines.map((_, i) => (
            <div key={i} className={errorLines.has(i + 1) ? 'ed-ln ed-ln-err' : 'ed-ln'}>{i + 1}</div>
          ))}
        </div>
        <div className="ed-code">
          <pre className="ed-hl" ref={preRef} aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: highlightDSL(value) }} />
          <textarea
            ref={taRef}
            className="ed-ta"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onScroll={syncScroll}
            onKeyDown={onKeyDown}
          />
        </div>
      </div>
      <div className={`ed-status ${errors.length ? 'is-err' : 'is-ok'}`}>
        {errors.length === 0 ? (
          <span className="ed-status-row"><span className="ed-dot" /> Parsed successfully</span>
        ) : (
          <span className="ed-status-row"><span className="ed-dot" /> {errors.length} {errors.length === 1 ? 'error' : 'errors'}</span>
        )}
      </div>
      {errors.length > 0 && (
        <div className="ed-errors">
          {errors.map((e, i) => (
            <button key={i} className="ed-err" onClick={() => jumpToLine(e.line)}>
              <span className="ed-err-line">line {e.line}</span>
              <span className="ed-err-msg">{e.message}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

Object.assign(window, { CodeEditor, highlightDSL });
