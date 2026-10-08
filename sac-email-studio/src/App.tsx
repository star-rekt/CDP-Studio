import { useMemo, useState, useCallback, useEffect } from 'react';
import { compose } from './model/compose';
import { EmailHeader, EmailBody, Direction } from './render/Email';
import { Ctx, EMPTY, FRESH_PIC, sizeOf, type Edits, type Pic } from './edit/store';
import { PicturePanel } from './edit/Picture';
import { fontCheck, type FontReport } from './fonts';
import TYPE from './data/typography.json';

type View = 'headers' | 'bodies';

export default function App() {
  const doc = useMemo(() => compose(), []);
  const [edits, setEdits] = useState<Edits>(EMPTY);
  const [mode, setMode] = useState<'preview' | 'edit'>('edit');
  const [selected, select] = useState<string | null>(null);
  const [view, setView] = useState<View>('headers');
  const [zoom, setZoom] = useState(0.34);
  // The panel is opened, not always there. Fixed to the right it sat over the
  // board, and the board scrolls sideways, so it covered whichever email you
  // scrolled under it.
  const [panel, setPanel] = useState(false);

  // What the kit actually served. Asked after the fonts settle, because
  // document.fonts.check() answers 'no' for everything while they load.
  const [fonts, setFonts] = useState<FontReport | null>(null);
  useEffect(() => {
    const want = (TYPE as { styles: { family: string; style: string }[] }).styles
      .map(st => ({ family: st.family,
                    weight: /ExtraBold|Black/.test(st.style) ? 800
                          : /Bold|SemiBold/.test(st.style) ? 700 : 400 }));
    const ask = () => setFonts(fontCheck(want));
    document.fonts?.ready.then(ask) ?? ask();
  }, []);

  const api = {
    edits, mode, selected,
    select: useCallback((id: string | null) => { select(id); if (id) setPanel(true); }, []),
    setText: useCallback((id: string, v: string) =>
      setEdits(e => ({ ...e, text: { ...e.text, [id]: v } })), []),
    nudge: useCallback((id: string, dx: number, dy: number) =>
      setEdits(e => ({ ...e, move: { ...e.move, [id]: { dx, dy } } })), []),
    resize: useCallback((id: string, scale: number) =>
      setEdits(e => ({ ...e, size: { ...e.size, [id]: scale } })), []),
    setPic: useCallback((id: string, p: Partial<Pic>) =>
      setEdits(e => ({ ...e, pic: { ...e.pic, [id]: { ...(e.pic[id] ?? FRESH_PIC), ...p } } })), []),
    reset: useCallback((id: string) => setEdits(e => {
      const t = { ...e.text }, m = { ...e.move }, p = { ...e.pic }, z = { ...e.size };
      delete t[id]; delete m[id]; delete p[id]; delete z[id];
      return { text: t, move: m, pic: p, size: z };
    }), []),
    resetAll: useCallback(() => setEdits(EMPTY), []),
  };

  const count = Object.keys(edits.text).length + Object.keys(edits.move).length
              + Object.keys(edits.pic).length + Object.keys(edits.size).length;

  return (
    <Ctx.Provider value={api}>
      <header className="bar">
        <strong>SAC Email Studio</strong>
        <span className="muted">{doc.brief.name} · {doc.brief.type} · grounded in {doc.spec.campaign}</span>
        <div className="seg">
          <button className={view === 'headers' ? 'on' : ''} onClick={() => setView('headers')}>7 headers</button>
          <button className={view === 'bodies' ? 'on' : ''} onClick={() => setView('bodies')}>7 bodies</button>
        </div>
        <div className="seg">
          <button className={mode === 'edit' ? 'on' : ''} onClick={() => setMode('edit')}>Edit</button>
          <button className={mode === 'preview' ? 'on' : ''} onClick={() => setMode('preview')}>Preview</button>
        </div>
        <label className="zoom">Zoom
          <input type="range" min={0.15} max={1} step={0.01} value={zoom}
                 onChange={e => setZoom(Number(e.target.value))} />
          {Math.round(zoom * 100)}%
        </label>
        {fonts && !fonts.ok && (
          <span className={'fontwarn' + (fonts.kitLoaded ? '' : ' bad')}
                title={fonts.kitLoaded
                  ? fonts.missing.map(m => `${m.family} ${m.weight} → ${m.usedInstead}`).join('\n')
                  : 'use.typekit.net did not load — check the network'}>
            {fonts.kitLoaded
              ? `${fonts.missing.length} weight(s) missing from the kit`
              : 'brand fonts did not load'}
          </span>
        )}
        <span className="muted">{count} edit(s)</span>
        <button onClick={api.resetAll} disabled={!count}>Reset all</button>
        <button className={panel ? 'on' : ''} onClick={() => setPanel(v => !v)}>
          {panel ? 'Close editor' : 'Open editor'}
        </button>
      </header>

      <main className={panel ? 'with-panel' : ''}>
        <div className="board" style={{ ['--z' as string]: zoom }}>
          {doc.sends.map((s, i) => (
            <section key={s.id} className="col">
              <h3>{s.id} · {s.label}<small>{s.date}</small></h3>
              <Direction doc={doc} i={i} />
              <div className="scaler">
                {view === 'headers' ? <EmailHeader doc={doc} i={i} /> : <EmailBody doc={doc} i={i} />}
              </div>
            </section>
          ))}
        </div>
      </main>

      {panel && (
      <aside className="panel">
        <button className="shut" onClick={() => setPanel(false)} aria-label="Close">&times;</button>
        {selected ? (
          <>
            <h4>Selected</h4>
            <code>{selected}</code>
            {selected.includes('/pic') || selected.endsWith('/photo')
              ? <PicturePanel id={selected} />
              : <>
                  <p className="muted">Click and type to edit. Hold <kbd>Alt</kbd> and drag to move it.</p>
                  <h4>Size</h4>
                  <label>
                    <span>Scale<b>{sizeOf(edits, selected).toFixed(2)}×</b></span>
                    <input type="range" min={0.4} max={2.5} step={0.01}
                           value={sizeOf(edits, selected)}
                           onChange={e => api.resize(selected, Number(e.target.value))} />
                  </label>
                  <div className="nudge">
                    {[-0.1, -0.02, +0.02, +0.1].map(d => (
                      <button key={d} onClick={() =>
                        api.resize(selected, Math.max(0.4, Math.min(2.5,
                          Math.round((sizeOf(edits, selected) + d) * 100) / 100)))}>
                        {d > 0 ? '+' : ''}{d}
                      </button>
                    ))}
                  </div>
                </>}
            <button onClick={() => api.reset(selected)}>Reset this</button>
          </>
        ) : (
          <>
            <h4>How to work here</h4>
            <ul>
              <li><b>Text</b> — click and type. Hold <kbd>Alt</kbd> and drag to move a run.</li>
              <li><b>Photographs</b> — drag to crop, scroll to zoom, or pick another in this panel.</li>
              <li><b>Sections</b> come from the brief: {doc.sends[0].sections.map(s => s.kind).join(', ')}…</li>
            </ul>
            <h4>Read from the brief</h4>
            <p className="muted">
              {doc.sends.length} sends · {doc.brief.categories.length} categories ·
              offer {doc.brief.offer} · {doc.brief.duration} ·
              {doc.brief.noCode ? ' no code' : ' code ' + doc.brief.code}
            </p>
          </>
        )}
      </aside>
      )}
    </Ctx.Provider>
  );
}
