/** The review flow, a wireframe beside the studio (review.html):
 *  1. the plan -- what the brief asks for, by type, with counts;
 *  2. each type reviewed in its own window -- its copy on the left, the asset,
 *     a few controls on the right -- and each asset confirmed (a change since
 *     asks for it again);
 *  3. the full editor (the studio as it is), once everything is confirmed --
 *     or straight away, skipping review.
 *  Same sessions, renderers and edits as the studio; nothing new to render. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { compose } from '../model/compose';
import { buildSheet, resolveBrief, sendsOf } from '../sheet/build';
import { templateById } from '../templates/registry';
import { specById } from '../templates/spec';
import { One } from '../render/One';
import { Ctx, FRESH_PIC, type Api, type Edits, type Pic, type Paint } from '../edit/store';
import { PicturePanel } from '../edit/Picture';
import { Swatches, SizeRow } from '../edit/Controls';
import { MediaControls, LibraryPanel } from '../edit/Media';
import { isMediaSlot } from '../model/media';
import { measureField } from '../edit/CopyFit';
import type { FieldFit } from '../model/copyFit';
import { listSessions, loadSession, saveSession, useAutosave, downloadFigmaFile, downloadPngs, type Card } from '../session/store';
import { AiReview } from './AiReview';
import { readBrief } from '../model/brief';
import { readBriefWithAi } from '../ai/client';
import type { AiParse } from '../ai/types';
import { SPECS } from '../templates/spec';
import { templateLabel } from '../templates/labels';
import { migrateSheet } from '../sheet/build';
import { listUserMedia, type UserMedia } from '../model/userMedia';
import { EMAIL_VARIANTS, SITE_VARIANTS, emailVariant } from '../templates/variants';
import type { EmailPart, Sheet, SheetAsset } from '../sheet/types';
import { Sections, hasSections } from './Sections';

/** What a designer calls each deliverable. */
const NAMES: Record<string, string> = {
  'hero-desktop': 'Homepage hero', 'hero-mobile': 'Mobile hero', 'email-body': 'Email', 'email-hero': 'Email header',
  'paid-social-1x1': 'Social · square', 'paid-social-4x5': 'Social · portrait', 'paid-social-9x16': 'Social · story',
  gt: 'Global banner', cb: 'Campaign banner', 'text-banner': 'Text banner', 'text-banner-mobile': 'Text banner · mobile',
  'compact-mobile': 'Compact banner', 'cplp-tile': 'Category tiles', 'pdp-badging-mock': 'Product page badge',
  'plp-badging-mock': 'Listing badge', 'rules-page': 'Rules page', 'text-link': 'Affiliate link', 'brand-tile': 'Brand tile',
  'logo-strip': 'Logo strip',
};
const ORDER = ['hero-desktop', 'email-body', 'email-hero', 'paid-social-1x1', 'paid-social-4x5', 'paid-social-9x16'];
const nameOf = (f: string) => NAMES[f] ?? f.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());

/** A copy field's label, from its id: what it is, not where it sits. */
const FIELDS: Record<string, string> = {
  title: 'Sale name', offer: 'Offer', lead: 'Offer lead', amount: 'Offer number', urgency: 'Urgency', cta: 'Button',
  code: 'Code', eyebrow: 'Eyebrow', qualifier: 'Terms', body: 'Body copy', subject: 'Subject line', preview: 'Preview text',
};
/** The brief's own lines (what the brief fills), shown first; the rest of a
 *  board's words (nav links, product placeholders) folded away. */
const MAIN = new Set(['title', 'offer', 'lead', 'amount', 'urgency', 'cta', 'code', 'eyebrow', 'qualifier', 'subject', 'preview']);
// A compiled board says what each line is (data-role, FigmaText); else read it off the id.
// A field's id after its asset's (and a section's own key: "email-body/e1~s1/…").
const after = (assetId: string, id: string) => id.slice(assetId.length).replace(/^~[^/]+/, '').slice(1);
const isMain = (assetId: string, f: { id: string; role?: string }) => f.role ? MAIN.has(f.role)
  : after(assetId, f.id).split('/').some(p => MAIN.has(p) || MAIN.has(p.replace(/-\d+$/, '')));
const fieldName = (assetId: string, id: string) => {
  const parts = after(assetId, id).split('/').filter(p => !/^\d+$/.test(p) && p !== 'label' && p !== 'value');
  const last = parts.at(-1) ?? id;
  return FIELDS[last] ?? last.replace(/-\d+$/, '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
};

/** What an asset was confirmed as: its design, sections, copy and its own edits. */
const signature = (s: Sheet, a: SheetAsset) => {
  const own = (m?: Record<string, unknown>) => Object.entries(m ?? {})
    .filter(([k]) => k.startsWith(`${a.id}/`) || k.startsWith(`${a.id}~`)).sort();
  const text = JSON.stringify([a.variant, a.parts ?? null, a.copy, own(s.edits.text), own(s.edits.pic), own(s.edits.move),
    own(s.edits.size), own(s.edits.paint)]);
  let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
type Status = 'todo' | 'done' | 'changed';
const statusOf = (s: Sheet, a: SheetAsset): Status =>
  !s.confirmed?.[a.id] ? 'todo' : s.confirmed[a.id] === signature(s, a) ? 'done' : 'changed';

const noop = () => {};

export function Review() {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [library, setLibrary] = useState<UserMedia[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [selected, select] = useState<string | null>(null);

  // A campaign named in the link opens straight away; otherwise, the start.
  const [starting, setStarting] = useState(!new URLSearchParams(location.search).get('s'));
  const [exporting, setExporting] = useState<'figma' | 'png' | null>(null);
  const [exportSaid, setExportSaid] = useState('');
  useEffect(() => {
    const want = new URLSearchParams(location.search).get('s');
    if (want) loadSession(want).then(setSheet, () => setStarting(true));
    listUserMedia().then(setLibrary, noop);
  }, []);
  const save = useAutosave(sheet as Sheet, !!sheet);
  const openSheet = (s: Sheet) => { history.replaceState(null, '', `?s=${encodeURIComponent(s.id)}`); setSheet(s); setStarting(false); };
  const toStart = () => { history.replaceState(null, '', location.pathname); setSheet(null); setOpen(null); setStarting(true); };

  if (starting) return <Start onOpen={openSheet} />;
  if (!sheet) return <main className="rv"><p className="rv-quiet">Opening…</p></main>;
  const setEdits = (f: (e: Edits) => Edits) =>
    setSheet(s => s && ({ ...s, edits: f(s.edits), updatedAt: new Date().toISOString() }));
  const api = {
    edits: sheet.edits, mode: 'edit', selected, selectedGroup: [], library,
    select, toggleGroup: noop, addToGroup: noop, setGroup: noop, clearGroup: noop,
    // The studio's reset marker means "back to the template": the edit goes, it isn't stored.
    setText: (id: string, v: string) => setEdits(e => {
      if (v !== '\u0000CLEAR') return { ...e, text: { ...e.text, [id]: v } };
      const text = { ...e.text }; delete text[id];
      return { ...e, text };
    }),
    nudge: (id: string, dx: number, dy: number) => setEdits(e => ({ ...e, move: { ...e.move, [id]: { dx, dy } } })),
    resize: (id: string, scale: number) => setEdits(e => ({ ...e, size: { ...e.size, [id]: scale } })),
    setPic: (id: string, p: Partial<Pic>) => setEdits(e => ({ ...e, pic: { ...e.pic, [id]: { ...(e.pic[id] ?? FRESH_PIC), ...p } } })),
    setPaint: (id: string, p: Paint) => setEdits(e => ({ ...e, paint: { ...e.paint, [id]: { ...(e.paint?.[id] ?? {}), ...p } } })),
    reset: (id: string) => setEdits(e => {
      const drop = <T,>(m: Record<string, T> = {}) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== id));
      return { ...e, text: drop(e.text), move: drop(e.move), size: drop(e.size), pic: drop(e.pic), paint: drop(e.paint) };
    }),
    resetAll: noop, addLibrary: async () => { throw new Error('Add images in the editor'); },
    retagLibrary: async () => {}, removeLibrary: async () => {},
    addGraphic: () => '', removeGraphic: noop, addCustomText: () => '', removeCustomText: noop, setCustomBackground: noop,
  } as unknown as Api;

  const template = templateById(sheet.templateId), outlook = specById(sheet.templateId);
  const formats = [...new Set(sheet.assets.map(a => a.format))]
    .sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
  const all = sheet.assets.every(a => statusOf(sheet, a) === 'done');
  const toEditor = async () => { await saveSession({ ...sheet, updatedAt: new Date().toISOString() }); location.href = '/'; };
  // Everything confirmed: straight out, to Figma or as PNGs.
  const out = async (how: 'figma' | 'png') => {
    setExporting(how); setExportSaid('');
    try {
      await saveSession({ ...sheet, updatedAt: new Date().toISOString() });
      await (how === 'figma' ? downloadFigmaFile : downloadPngs)(sheet.id, sheet.name);
      setExportSaid(how === 'figma' ? 'Downloaded. In Figma: Plugins → SAC Email Studio, then choose the file.'
        : `Downloaded ${sheet.assets.length} PNGs in one zip.`);
    } catch (e) { setExportSaid(e instanceof Error ? e.message : String(e)); }
    setExporting(null);
  };
  // More or fewer of a type: built again from the brief, keeping what's been done.
  const setCount = (format: string, n: number) => setSheet(s => {
    if (!s) return s;
    const plan = { ...s.plan, formats: [...new Set(s.assets.map(a => a.format))],
      quantities: { ...s.plan?.quantities, [format]: Math.max(1, Math.min(12, n)) } };
    const next = buildSheet(s.brief.text, s.templateId, s.name, s.brief.html, s.brief.ai, plan);
    const old = new Map(s.assets.map(a => [a.id, a]));
    return { ...next, assets: next.assets.map(a => old.has(a.id)
        ? { ...a, variant: old.get(a.id)!.variant, parts: old.get(a.id)!.parts } : a), edits: s.edits,
      direction: s.direction, formatDirections: s.formatDirections, confirmed: s.confirmed, id: s.id, createdAt: s.createdAt };
  });

  return <Ctx.Provider value={api}>
    <main className="rv">
      <button className="rv-link" onClick={toStart}>‹ All campaigns</button>
      <header className="rv-top">
        <div><h1>{sheet.name}</h1><p className="rv-quiet">{templateLabel(sheet.templateId, outlook?.name)}</p></div>
        <span className="rv-quiet">{save.state === 'saving' ? 'Saving…' : save.state === 'failed' ? 'Not saved' : 'Saved'}</span>
      </header>
      {!sheet.brief.ai && <p className="rv-note">The brief was read without AI. Check each asset's copy as you review it.</p>}
      <ul className="rv-plan">
        {formats.map(f => {
          const list = sheet.assets.filter(a => a.format === f), done = list.filter(a => statusOf(sheet, a) === 'done').length;
          return <li key={f} className={done === list.length ? 'is-done' : ''}>
            <div className="rv-type"><b>{nameOf(f)}</b>
              <span className="rv-quiet">{done === list.length ? 'All confirmed' : `${done} of ${list.length} confirmed`}</span></div>
            <div className="rv-count">
              <button aria-label="Fewer" onClick={() => setCount(f, list.length - 1)} disabled={list.length <= 1}>−</button>
              <span>{list.length}</span>
              <button aria-label="More" onClick={() => setCount(f, list.length + 1)}>+</button>
            </div>
            <button className="rv-go" onClick={() => { select(null); setOpen(f); }}>{done === list.length ? 'View' : 'Review'}</button>
          </li>;
        })}
      </ul>
      {all && <section className="rv-export">
        <div><b>Everything is confirmed</b>
          <span className="rv-quiet">{exporting ? `Rendering ${sheet.assets.length} assets… long emails take a few minutes.` : exportSaid || 'Take it to Figma, or download it.'}</span></div>
        <button className="rv-primary" disabled={!!exporting} onClick={() => out('figma')}>{exporting === 'figma' ? 'Exporting…' : 'Export to Figma'}</button>
        <button className="rv-go" disabled={!!exporting} onClick={() => out('png')}>{exporting === 'png' ? 'Rendering…' : 'Download PNGs'}</button>
      </section>}
      <footer className="rv-foot">
        <button className="rv-link" onClick={toEditor}>Skip to editor</button>
        <button className="rv-primary" disabled={!all} onClick={toEditor}>Open editor</button>
      </footer>
      {open && template && outlook && <ReviewType format={open} sheet={sheet} setSheet={setSheet}
        template={template} outlook={outlook} selected={selected} onClose={() => { setOpen(null); select(null); }} />}
    </main>
  </Ctx.Provider>;
}

function ReviewType({ format, sheet, setSheet, template, outlook, selected, onClose }: {
  format: string; sheet: Sheet; setSheet: (f: (s: Sheet | null) => Sheet | null) => void;
  template: NonNullable<ReturnType<typeof templateById>>; outlook: NonNullable<ReturnType<typeof specById>>;
  selected: string | null; onClose: () => void;
}) {
  const list = sheet.assets.filter(a => a.format === format);
  const [i, setI] = useState(() => Math.max(0, list.findIndex(a => statusOf(sheet, a) !== 'done')));
  const a = list[Math.min(i, list.length - 1)];
  const doc = useMemo(() => compose(sheet.brief.text, sendsOf(sheet), resolveBrief(sheet.brief.text, sheet.brief.html, sheet.brief.ai)),
    [sheet]);
  const sendIndex = a.scope.send ? doc.sends.findIndex(s => s.id === a.scope.send) : -1;

  // The asset fitted to its pane: whole for a banner or a hero, by width for an email.
  const pane = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<[number, number]>([800, 600]);
  useLayoutEffect(() => {
    const el = pane.current; if (!el) return;
    const fit = () => setRoom([el.clientWidth - 48, el.clientHeight - 48]);
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  // Its height as drawn: an email of sections is as tall as they are.
  const [drawn, setDrawn] = useState(a.size[1]);
  useLayoutEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => setDrawn(el.offsetHeight || a.size[1])); ro.observe(el); return () => ro.disconnect();
  }, [a.id, a.size]);
  const tall = drawn > a.size[0] * 2;
  const fit = Math.min(1, room[0] / a.size[0], tall ? Infinity : room[1] / drawn);
  const whole = Math.min(1, room[0] / a.size[0], room[1] / drawn);
  // Zoom: 'fit' (by width for an email, whole otherwise), 'whole', or a scale.
  const [zoom, setZoom] = useState<'fit' | 'whole' | number>('fit');
  useEffect(() => setZoom('fit'), [a.id]);
  const k = zoom === 'fit' ? fit : zoom === 'whole' ? whole : zoom;
  const step = (by: number) => setZoom(Math.max(0.05, Math.min(3, Math.round(k * by * 100) / 100)));

  // Its copy: every editable run on it, as it reads now.
  // The list is the asset's own lines, read once per asset and design from
  // what the template draws (not what's typed): emptying a line keeps its field.
  const [fields, setFields] = useState<Fld[]>([]);
  useLayoutEffect(() => {
    const t = setTimeout(() => {
      const seen = new Set<string>();
      setFields([...stage.current?.querySelectorAll<HTMLElement>('.ed[data-id]') ?? []]
        .map(e => ({ id: e.dataset.id!, text: e.dataset.default ?? e.innerText, role: e.closest<HTMLElement>('[data-role]')?.dataset.role }))
        .filter(f => !seen.has(f.id) && seen.add(f.id) && !/^\W*(%|off)?\W*$/i.test(f.text.trim())));
    }, 50);
    return () => clearTimeout(t);
  }, [a.id, a.variant, JSON.stringify(a.parts)]);
  // How each line fits now, measured as the studio's copy check measures it.
  const [fits, setFits] = useState<Record<string, FieldFit>>({});
  useLayoutEffect(() => {
    const t = setTimeout(() => {
      const out: Record<string, FieldFit> = {};
      for (const f of fields) {
        const el = stage.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(f.id)}"]`);
        if (el) out[f.id] = measureField(el, el.innerText);
      }
      setFits(out);
    }, 120);
    return () => clearTimeout(t);
  }, [fields, sheet.edits.text, a.variant]);

  // The side panels' widths, dragged by the bars between them, kept per browser.
  const [cols, setCols] = useState<[number, number]>(() => {
    try { const v = JSON.parse(localStorage.getItem('rv-cols') ?? ''); if (Array.isArray(v) && v.length === 2) return v as [number, number]; }
    catch { /* none yet, or no storage */ }
    return [300, 380];
  });
  const drag = (side: 0 | 1) => (e: React.MouseEvent) => {
    e.preventDefault();
    const x0 = e.clientX, w0 = cols[side];
    const move = (m: MouseEvent) => setCols(c => {
      const w = Math.max(220, Math.min(720, w0 + (side ? x0 - m.clientX : m.clientX - x0)));
      const next: [number, number] = side ? [c[0], w] : [w, c[1]];
      try { localStorage.setItem('rv-cols', JSON.stringify(next)); } catch { /* fine */ }
      return next;
    });
    const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); document.body.style.cursor = ''; };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up); document.body.style.cursor = 'col-resize';
  };

  const status = statusOf(sheet, a);
  const confirm = () => {
    setSheet(s => s && ({ ...s, confirmed: { ...s.confirmed, [a.id]: signature(s, a) }, updatedAt: new Date().toISOString() }));
    const next = list.findIndex((x, j) => j > i && statusOf(sheet, x) !== 'done');
    if (next >= 0) setI(next);
  };
  const setDesign = (variant: string) => setSheet(s => s && ({ ...s, updatedAt: new Date().toISOString(),
    assets: s.assets.map(x => (/^email-/.test(a.format) ? x.scope.send === a.scope.send && /^email-/.test(x.format) : x.id === a.id)
      ? { ...x, variant, parts: undefined } : x) }));
  const setParts = (parts: EmailPart[] | undefined) => setSheet(s => s && ({ ...s, updatedAt: new Date().toISOString(),
    assets: s.assets.map(x => x.id === a.id ? { ...x, parts } : x) }));
  const emailDesigns = /^email-/.test(format) && sendIndex >= 0 ? EMAIL_VARIANTS[sheet.templateId] ?? [] : [];
  const siteDesigns = SITE_VARIANTS[sheet.templateId]?.[format] ?? [];
  const designs = emailDesigns.length ? emailDesigns : siteDesigns;
  const design = emailDesigns.length ? emailVariant(sheet.templateId, a.variant, sendIndex)?.id
    : siteDesigns.find(d => d.id === a.variant)?.id ?? siteDesigns[0]?.id;
  const kind = !selected ? null : selected.endsWith('/photo') || /\/pic$|\/el\//.test(selected)
    || document.querySelector(`[data-id="${CSS.escape(selected)}"]`)?.matches('.pic:not(.media)') ? 'photo'
    : isMediaSlot(selected) ? 'media' : 'text';

  return <div className="rv-sheet" role="dialog" aria-label={nameOf(format)}>
    <header className="rv-bar">
      <button className="rv-link" onClick={onClose}>‹ All assets</button>
      <h2>{nameOf(format)}</h2>
      {list.length > 1 && <nav className="rv-carousel">
        <button onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} aria-label="Previous">‹</button>
        {list.map((x, j) => <button key={x.id} className={`rv-dot is-${statusOf(sheet, x)}${j === i ? ' is-on' : ''}`}
          onClick={() => setI(j)} title={x.label}>{j + 1}</button>)}
        <button onClick={() => setI(Math.min(list.length - 1, i + 1))} disabled={i === list.length - 1} aria-label="Next">›</button>
      </nav>}
      <span className="rv-quiet rv-label">{a.label}</span>
    </header>
    <div className="rv-body" style={{ gridTemplateColumns: `${cols[0]}px 6px 1fr 6px ${cols[1]}px` }}>
      <aside className="rv-copy">
        <h3>Copy</h3>
        {fields.filter(f => isMain(a.id, f)).map(f => <Field key={f.id} f={f} fit={fits[f.id]} name={f.role && FIELDS[f.role] ? FIELDS[f.role] : fieldName(a.id, f.id)} sheet={sheet} setSheet={setSheet} />)}
        {!fields.some(f => isMain(a.id, f)) && <p className="rv-quiet">Nothing from the brief on this one.</p>}
        {fields.some(f => !isMain(a.id, f)) && <details className="rv-more"><summary>More copy</summary>
          {fields.filter(f => !isMain(a.id, f)).map(f => <Field key={f.id} f={f} fit={fits[f.id]} name={f.role && FIELDS[f.role] ? FIELDS[f.role] : fieldName(a.id, f.id)} sheet={sheet} setSheet={setSheet} />)}
        </details>}
      </aside>
      <div className="rv-split" onMouseDown={drag(0)} role="separator" aria-orientation="vertical" title="Drag to resize" />
      <section className="rv-stage" ref={pane}>
        <div className="rv-zoom" role="group" aria-label="Zoom">
          <button onClick={() => step(1 / 1.25)} aria-label="Zoom out">−</button>
          <button className="rv-zoom-k" onClick={() => setZoom('fit')} title="Fit to width">{Math.round(k * 100)}%</button>
          <button onClick={() => step(1.25)} aria-label="Zoom in">+</button>
          <button className={`rv-zoom-all${zoom === 'whole' ? ' is-on' : ''}`} onClick={() => setZoom('whole')} title="See the whole asset">Fit all</button>
        </div>
        <div style={{ width: a.size[0] * k, height: drawn * k }}>
          <div ref={stage} style={{ width: a.size[0], transform: `scale(${k})`, transformOrigin: '0 0' }}>
            <One asset={a} doc={doc} template={template} outlook={outlook}
              direction={sheet.direction} formatDirections={sheet.formatDirections} />
          </div>
        </div>
      </section>
      <div className="rv-split" onMouseDown={drag(1)} role="separator" aria-orientation="vertical" title="Drag to resize" />
      {/* The studio's panel styles (thumbnail grids, swatches), in place. */}
      <aside className="rv-edit panel">
        {designs.length > 1 && <><h3>Design</h3>
          <select value={design} onChange={e => setDesign(e.target.value)}>
            {designs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select></>}
        {hasSections(sheet.templateId, format) && design && <><h3>Sections</h3>
          <Sections asset={a} design={design} setParts={setParts}
            show={top => pane.current?.scrollTo({ top: top * k, behavior: 'smooth' })} /></>}
        {kind !== 'photo' && <h3>{kind === 'media' ? 'Logo or graphic' : kind === 'text' ? 'Text' : 'Edit'}</h3>}
        {!selected && <p className="rv-quiet">Click a photo, logo or line of copy on the asset.</p>}
        {kind === 'photo' && <PicturePanel id={selected!} />}
        {kind === 'media' && <><MediaControls id={selected!} />
          <LibraryPanel selected={selected} assets={[{ id: a.id, label: a.label, size: a.size }]} /></>}
        {kind === 'text' && <><h4>Colour</h4><Swatches id={selected!} /><h4>Size</h4><SizeRow id={selected!} /></>}
      </aside>
    </div>
    <AiReview sheet={sheet} asset={a} />
    <footer className="rv-bar rv-bottom">
      <span className={`rv-state is-${status}`}>{status === 'done' ? 'Confirmed' : status === 'changed' ? 'Changed since confirming' : 'Not confirmed'}</span>
      <button className="rv-primary" onClick={confirm} disabled={status === 'done'}>
        {status === 'changed' ? 'Confirm again' : status === 'done' ? 'Confirmed' : 'Confirm'}</button>
    </footer>
  </div>;
}

type Fld = { id: string; text: string; role?: string };
const FIT_WORDS = { ok: 'Fits', contract: 'Shrinks to fit', wrap: 'Too long' } as const;

/** One line of copy: edits the same run as typing on the asset does, says
 *  whether it fits, and can go back to the template's own words. */
function Field({ f, fit, name, sheet, setSheet }: { f: Fld; fit?: FieldFit; name: string; sheet: Sheet;
  setSheet: (f: (s: Sheet | null) => Sheet | null) => void }) {
  const edited = f.id in sheet.edits.text, value = sheet.edits.text[f.id] ?? f.text;
  const set = (text?: string) => setSheet(s => {
    if (!s) return s;
    const next = { ...s.edits.text };
    if (text === undefined) delete next[f.id]; else next[f.id] = text;
    return { ...s, updatedAt: new Date().toISOString(), edits: { ...s.edits, text: next } };
  });
  return <label className={`rv-field is-${value.trim() ? fit?.status ?? 'ok' : 'empty'}`}>
    <span className="rv-field-head">{name}
      {edited && <button type="button" className="rv-link" onClick={() => set()}>Restore</button>}</span>
    <textarea rows={Math.min(5, Math.max(1, value.split('\n').length, Math.ceil(value.length / 32)))} value={value}
      placeholder="Empty: this line shows nothing" onChange={e => set(e.target.value)} />
    {value.trim() ? fit && <small>{FIT_WORDS[fit.status]}{fit.ideal ? ` · ${fit.chars} of ${fit.ideal} characters` : ''}
      {fit.status !== 'ok' && fit.note ? ` · ${fit.note}` : ''}</small>
      : <small>Empty</small>}
  </label>;
}

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(+d) ? '' : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

/** Step 1: start a campaign from its brief, or open one. */
function Start({ onOpen }: { onOpen: (s: Sheet) => void }) {
  const [cards, setCards] = useState<Card[] | null>(null);
  useEffect(() => { listSessions().then(setCards, () => setCards([])); }, []);
  const field = useRef<HTMLDivElement>(null);
  const [brief, setBrief] = useState(''), [name, setName] = useState('');
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  // The brief says what kind of sale it is; the templates that fit come first, the one fit chosen.
  const shown = SPECS.filter(t => t.exposed !== false);
  const read = brief.trim().length >= 40 ? readBrief(field.current?.innerHTML || brief, '', brief) : undefined;
  const fits = read?.typeConfident ? shown.filter(t => t.type === read.type) : [];
  const [chosen, setChosen] = useState<string | null>(null);
  const templateId = chosen && shown.some(t => t.id === chosen) ? chosen : (fits[0] ?? shown[0]).id;

  const create = async () => {
    setBusy(true); setProblem('');
    let ai: AiParse | undefined;
    try { ai = (await readBriefWithAi(brief)).parse; }
    catch { /* built from the brief's own wording; the plan screen says so */ }
    try {
      const sheet = buildSheet(brief, templateId, name.trim(), field.current?.innerHTML ?? '', ai);
      await saveSession(sheet);
      onOpen(sheet);
    } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  const open = async (id: string) => {
    try { onOpen(await loadSession(id)); } catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
  };
  // A campaign saved elsewhere (a file from the Sessions folder, a teammate's):
  // read, brought up to date, saved here, opened.
  const pick = useRef<HTMLInputElement>(null);
  // Starts in Documents (where SAC_Studio keeps its Sessions folder) and
  // remembers the folder last picked from; a browser without that picker
  // gets the plain file dialog.
  const choose = async () => {
    const picker = (window as unknown as { showOpenFilePicker?: (o: object) => Promise<{ getFile(): Promise<File> }[]> }).showOpenFilePicker;
    if (!picker) return pick.current?.click();
    try {
      const [handle] = await picker({ id: 'sac-campaigns', startIn: 'documents', multiple: false,
        types: [{ description: 'Campaign', accept: { 'application/json': ['.json'] } }] });
      await importFile(await handle.getFile());
    } catch (e) { if ((e as Error).name !== 'AbortError') setOpenProblem((e as Error).message); }
  };
  const [all, setAll] = useState(false), [find, setFind] = useState('');
  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      const sheet = migrateSheet(raw.sheet ?? raw);
      if (!sheet.id || !Array.isArray(sheet.assets)) throw new Error('That file isn\u2019t a campaign.');
      await saveSession(sheet);
      onOpen(sheet);
    } catch (e) { setOpenProblem(e instanceof SyntaxError ? 'That file isn\u2019t a campaign.' : e instanceof Error ? e.message : String(e)); }
  };
  const [openProblem, setOpenProblem] = useState('');

  return <main className="rv rv-start">
    <header className="rv-hero">
      <h1 className="rv-brand">SAC Studio<span aria-hidden>.</span></h1>
    </header>
    <div className="rv-start-grid">
      <section className="rv-card">
        <h2>New campaign</h2>
        <label className="rv-in"><span>Name</span>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="From the brief if left empty" /></label>
        <label className="rv-in"><span>Brief</span>
          <div ref={field} className="rv-paste" contentEditable suppressContentEditableWarning
            data-empty="Paste the brief here" onInput={e => setBrief(e.currentTarget.innerText)} /></label>
        <label className="rv-in"><span>Template</span>
          <select value={templateId} onChange={e => setChosen(e.target.value)}>
            {[...fits, ...shown.filter(t => !fits.includes(t))].map(t => <option key={t.id} value={t.id}>{templateLabel(t.id, t.name)}</option>)}
          </select></label>
        {problem && <p className="rv-note">{problem}</p>}
        <button className="rv-primary" disabled={brief.trim().length < 40 || busy} onClick={create}>
          {busy ? 'Reading the brief…' : 'Create campaign'}</button>
      </section>
      <section className="rv-card">
        <h2>{all ? 'All campaigns' : 'Recent'}</h2>
        {!cards ? <p className="rv-quiet">Loading…</p> : !cards.length ? <p className="rv-quiet">No campaigns yet.</p>
          : <>
            {all && <input className="rv-find" value={find} onChange={e => setFind(e.target.value)} placeholder="Find a campaign" autoFocus />}
            <ul className={`rv-list${all ? ' is-all' : ''}`}>{cards
              .filter(c => !all || !find.trim() || c.name.toLowerCase().includes(find.trim().toLowerCase()))
              .slice(0, all ? undefined : 5).map(c => <li key={c.id}><button onClick={() => open(c.id)}>
              <b>{c.name}</b><span className="rv-quiet">{templateLabel(c.templateId, specById(c.templateId)?.name)} · {when(c.updatedAt)}</span>
            </button></li>)}</ul></>}
        <div className="rv-row">
          {cards && cards.length > 5 && <button className="rv-ghost" onClick={() => { setAll(!all); setFind(''); }}>
            {all ? 'Show recent' : `All campaigns (${cards.length})`}</button>}
          <button className="rv-ghost" onClick={choose}>Import a file…</button>
        </div>
        <input ref={pick} type="file" accept=".json,application/json" hidden onChange={e => { void importFile(e.target.files?.[0]); e.target.value = ''; }} />
        {openProblem && <p className="rv-note">{openProblem}</p>}
      </section>
    </div>
  </main>;
}
