import { useMemo, useState, useCallback, useEffect } from 'react';
import { compose } from './model/compose';
import { buildSheet } from './sheet/build';
import { sheetHash, type Sheet } from './sheet/types';
import { TEMPLATES, templateById } from './templates/registry';
import { SPECS, specById } from './templates/spec';
import { Direction } from './render/Email';
import { One } from './render/One';
import { BriefPanel, JudgePanel, AiHealth } from './ai/Panel';
import { Ctx, EMPTY, FRESH_PIC, sizeOf, type Edits, type Pic } from './edit/store';
import { PicturePanel } from './edit/Picture';
import { outlookFor } from './templates/spec';
import { fontCheck, type FontReport } from './fonts';
import TYPE from './data/typography.json';
import BRIEF_TEXT from './data/brief.txt?raw';

/** Formats whose order in the tab bar follows how a campaign is actually
 *  reviewed: the things it is judged on first, the plumbing last. */
const ORDER = ['hero-desktop', 'hero-mobile', 'email-hero', 'email-body',
  'paid-social-1x1', 'paid-social-4x5', 'paid-social-9x16', 'cplp-tile',
  'gt', 'cb', 'text-banner', 'text-banner-mobile', 'compact-mobile',
  'plp-badging-mock', 'pdp-badging-mock', 'logo-strip'];
const rank = (f: string) => { const i = ORDER.indexOf(f); return i < 0 ? 99 : i; };

export default function App() {
  const [templateId, setTemplateId] = useState(TEMPLATES[0].id);
  const [sheet, setSheet] = useState<Sheet>(() => buildSheet(BRIEF_TEXT, TEMPLATES[0].id));
  const doc = useMemo(() => compose(BRIEF_TEXT), []);
  const template = templateById(sheet.templateId)!;
  const outlook = specById(sheet.templateId)!;

  const [mode, setMode] = useState<'preview' | 'edit'>('edit');
  const [selected, select] = useState<string | null>(null);
  const [panel, setPanel] = useState(false);
  const [zoom, setZoom] = useState(0.34);
  const [tab, setTab] = useState('email-hero');
  const [side, setSide] = useState<'design' | 'claude'>('design');
  const [judging, setJudging] = useState<string | null>(null);

  const edits = sheet.edits;
  const setEdits = useCallback((f: (e: Edits) => Edits) =>
    setSheet(s => ({ ...s, edits: f(s.edits), updatedAt: new Date().toISOString() })), []);

  const [fonts, setFonts] = useState<FontReport | null>(null);
  useEffect(() => {
    const want = (TYPE as { styles: { family: string; style: string }[] }).styles
      .map(st => ({ family: st.family,
                    weight: /ExtraBold|Black/.test(st.style) ? 800
                          : /Bold|SemiBold/.test(st.style) ? 700 : 400 }));
    const ask = () => setFonts(fontCheck(want));
    document.fonts?.ready.then(ask) ?? ask();
  }, []);

  const pickTemplate = (id: string) => {
    setTemplateId(id);
    // The template decides the look; the brief decides the content and the
    // count, so a rebuild keeps the edits rather than discarding the work.
    setSheet(s => ({ ...buildSheet(BRIEF_TEXT, id, s.name), edits: s.edits, id: s.id }));
  };

  const api = {
    edits, mode, selected,
    select: useCallback((id: string | null) => { select(id); if (id) setPanel(true); }, []),
    setText: useCallback((id: string, v: string) =>
      setEdits(e => ({ ...e, text: { ...e.text, [id]: v } })), [setEdits]),
    nudge: useCallback((id: string, dx: number, dy: number) =>
      setEdits(e => ({ ...e, move: { ...e.move, [id]: { dx, dy } } })), [setEdits]),
    resize: useCallback((id: string, scale: number) =>
      setEdits(e => ({ ...e, size: { ...e.size, [id]: scale } })), [setEdits]),
    setPic: useCallback((id: string, p: Partial<Pic>) =>
      setEdits(e => ({ ...e, pic: { ...e.pic, [id]: { ...(e.pic[id] ?? FRESH_PIC), ...p } } })), [setEdits]),
    reset: useCallback((id: string) => setEdits(e => {
      const t = { ...e.text }, m = { ...e.move }, p = { ...e.pic }, z = { ...e.size };
      delete t[id]; delete m[id]; delete p[id]; delete z[id];
      return { text: t, move: m, pic: p, size: z };
    }), [setEdits]),
    resetAll: useCallback(() => setEdits(() => EMPTY), [setEdits]),
  };

  const count = Object.keys(edits.text).length + Object.keys(edits.move).length
              + Object.keys(edits.pic).length + Object.keys(edits.size).length;

  const formats = useMemo(() => {
    const seen = new Map<string, number>();
    for (const a of sheet.assets) seen.set(a.format, (seen.get(a.format) ?? 0) + 1);
    return [...seen.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [sheet]);

  const shown = sheet.assets.filter(a => a.format === tab);
  const judged = shown.find(a => a.id === judging) ?? shown[0];
  useEffect(() => { if (!formats.some(([f]) => f === tab) && formats.length) setTab(formats[0][0]); },
    [formats, tab]);

  return (
    <Ctx.Provider value={api}>
      <header className={"bar" + (panel ? " with-panel" : "")}>
        <strong>SAC Email Studio</strong>
        <select value={templateId} onChange={e => pickTemplate(e.target.value)} title="The template decides the look; the brief decides the content">
          {SPECS.map(t => (
            <option key={t.id} value={t.id}>
              {t.name} — {templateById(t.id)?.formats.length ?? 0} formats
            </option>
          ))}
        </select>
        <span className="muted">{sheet.assets.length} assets · {sheet.name} · #{sheetHash(sheet)}</span>
        <div className="seg">
          <button className={mode === 'edit' ? 'on' : ''} onClick={() => setMode('edit')}>Edit</button>
          <button className={mode === 'preview' ? 'on' : ''} onClick={() => setMode('preview')}>Preview</button>
        </div>
        <label className="zoom">Zoom
          <input type="range" min={0.1} max={1} step={0.01} value={zoom}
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

      <nav className={"tabs" + (panel ? " with-panel" : "")}>
        {formats.map(([f, n]) => (
          <button key={f} className={f === tab ? 'on' : ''} onClick={() => setTab(f)}>
            {f}<span>{n}</span>
          </button>
        ))}
      </nav>

      <main className={panel ? 'with-panel' : ''}>
        <div className="board" style={{ ['--z' as string]: zoom }}>
          {shown.map(a => {
            const sendIndex = a.scope.send
              ? doc.sends.findIndex(s => s.id === a.scope.send) : -1;
            return (
              <section key={a.id} className="col">
                <h3>{a.label}<small>{a.format} · {a.size[0]}×{a.size[1]}</small></h3>
                {mode === 'edit' && <p className="why">{a.because}</p>}
                {sendIndex >= 0 && a.format === 'email-hero' && <Direction doc={doc} i={sendIndex} />}
                <div className="scaler">
                  <One asset={a} doc={doc} template={template} outlook={outlook} />
                </div>
              </section>
            );
          })}
        </div>
      </main>

      {panel && (
      <aside className="panel">
        <button className="shut" onClick={() => setPanel(false)} aria-label="Close">&times;</button>
        <div className="aitab">
          <button className={side === 'design' ? 'on' : ''} onClick={() => setSide('design')}>Design</button>
          <button className={side === 'claude' ? 'on' : ''} onClick={() => setSide('claude')}>Claude</button>
        </div>

        {side === 'claude' ? (
          <>
            <AiHealth />
            <h4>The brief</h4>
            <BriefPanel text={BRIEF_TEXT} />
            <h4>Look at an asset</h4>
            {shown.length > 1 && (
              <select value={judged?.id ?? ''} onChange={e => setJudging(e.target.value)}>
                {shown.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            )}
            {judged
              ? <JudgePanel asset={judged} templateId={sheet.templateId} />
              : <p className="muted">Nothing on this tab to judge.</p>}
          </>
        ) : selected ? (
          <>
            <h4>Selected</h4>
            <code>{selected}</code>
            {selected.includes('/pic') || selected.includes('/el/') || selected.endsWith('/photo') || selected.endsWith('/ground')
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
            <h4>{outlook.name}</h4>
            <p className="muted">{outlook.why}</p>
            <h4>Outlook for this tab</h4>
            <ul>
              {Object.entries(outlookFor(outlook, tab)).map(([k, v]) => (
                <li key={k}><b>{k}</b> {String(v)}</li>
              ))}
            </ul>
            <h4>This campaign</h4>
            <ul>
              <li>{sheet.assets.length} assets across {formats.length} types</li>
              <li>{template.formats.length} formats on this board</li>
              <li>hash #{sheetHash(sheet)}</li>
            </ul>
            <h4>How to work here</h4>
            <ul>
              <li><b>Text</b> — click and type. <kbd>Alt</kbd>-drag to move.</li>
              <li><b>Photographs</b> — drag to crop, scroll to zoom.</li>
            </ul>
          </>
        )}
      </aside>
      )}
    </Ctx.Provider>
  );
}
