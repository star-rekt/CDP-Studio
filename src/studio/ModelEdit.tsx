/** Build's editing of an asset drawn by the Figma-model renderer (src/render/figma-model/session.ts): its copy
 *  (retype any text), its pictures (click one: pan, zoom, turn, straighten, reset, swap it for one of the
 *  campaign's files), and layers hidden or shown. Everything the designer does goes to `edits.modelEdits[asset]`,
 *  over assembly's own `edits.model[asset].over`, which is never touched here. A review of the drawn asset
 *  (review.ts) is shown as a score, collapsed, with its one-word flags. */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Sheet, SheetAsset } from '../sheet/types';
import type { UserMedia } from '../model/userMedia';
import type { Captured, FNode, ImageOverride } from '../render/figma-model/FigmaModel';
import { useCapture } from '../render/figma-model/captures';
import { ImageControls, startPan } from '../render/figma-model/ImageEdit';
import { mergeOver, type ModelEdits } from '../render/figma-model/session';
import { reviewFromAssembly, reviewInPage, scoreOf, type Review, type Flag } from '../render/figma-model/review';

export type Sel = { kind: 'text' | 'image'; id: string } | null;
type SetSheet = (f: (s: Sheet | null) => Sheet | null) => void;

/** Layers of a capture by id (their names, words, and which hold a picture). */
const INDEX = new Map<string, Map<string, FNode>>();
const indexOf = (data: Captured) => {
  let m = INDEX.get(data.slug);
  if (!m) { m = new Map(); const walk = (n: FNode) => { m!.set(n.id, n); n.children?.forEach(walk); }; walk(data.document); INDEX.set(data.slug, m); }
  return m;
};
const hasPicture = (n: FNode) => n.visible !== false && (n.fills ?? []).some(f => f.type === 'IMAGE' && f.visible !== false);

const edit = (setSheet: SetSheet, assetId: string, f: (m: ModelEdits) => ModelEdits) => setSheet(s => s && ({ ...s, updatedAt: new Date().toISOString(),
  edits: { ...s.edits, modelEdits: { ...s.edits.modelEdits, [assetId]: f(s.edits.modelEdits?.[assetId] ?? {}) } } }));
const rootOf = (assetId: string) => document.querySelector<HTMLElement>(`[data-model-asset="${CSS.escape(assetId)}"]`);

/** What the designer has changed of one layer, dropped: its words, its picture (swap and edits), its hidden state. */
const restoreLayer = (m: ModelEdits, id: string): ModelEdits => {
  const drop = <T,>(r?: Record<string, T>) => r && Object.fromEntries(Object.entries(r).filter(([k]) => k !== id));
  return { ...m, text: drop(m.text), image: drop(m.image), hidden: drop(m.hidden) };
};

/** The asset's drawn overrides, from its session. */
const drawnOf = (sheet: Sheet, a: SheetAsset) => sheet.edits.model?.[a.id] && mergeOver(sheet.edits.model[a.id].over, sheet.edits.modelEdits?.[a.id]);

/** The pointer on a model asset: the topmost text under it is selected; else the smallest picture, which a drag pans. `scale` is the zoom shown at. */
export function modelPointerDown(e: React.PointerEvent, a: SheetAsset, sheet: Sheet, data: Captured | null, scale: number, setSheet: SetSheet, select: (s: Sel) => void) {
  const root = rootOf(a.id), over = drawnOf(sheet, a);
  if (!root || !over || !data) return;
  const inside = (r: DOMRect) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  const area = (r: DOMRect) => r.width * r.height;
  const text = [...root.querySelectorAll<HTMLElement>('[data-figma-text]')].filter(t => t.textContent?.trim())
    .map(t => ({ t, r: (t.firstElementChild ?? t).getBoundingClientRect() })).filter(({ r }) => inside(r)).sort((x, y) => area(x.r) - area(y.r))[0];
  if (text) { select({ kind: 'text', id: text.t.dataset.figma! }); return; }
  const idx = indexOf(data);
  const pics = [...root.querySelectorAll<HTMLElement>('[data-override-image]')]
    .map(el => ({ el, id: el.dataset.overrideImage!, r: el.getBoundingClientRect() }));
  const own = [...root.querySelectorAll<HTMLElement>('[data-figma]')].filter(el => { const n = idx.get(el.dataset.figma!); return n && hasPicture(n) && !over.image?.[n.id] && !over.hidden?.[n.id]; })
    .map(el => ({ el, id: el.dataset.figma!, r: el.getBoundingClientRect() })).filter(p => p.r.width > 40 && p.r.height > 40);
  const hit = [...pics, ...own].filter(p => inside(p.r)).sort((x, y) => area(x.r) - area(y.r))[0];
  if (!hit) { select(null); return; }
  select({ kind: 'image', id: hit.id });
  const cur = over.image?.[hit.id];
  if (!cur) return;
  e.preventDefault();
  startPan(hit.el, e, cur, pan => edit(setSheet, a.id, m => ({ ...m, image: { ...m.image, [hit.id]: { ...m.image?.[hit.id], pan } } })), scale);
}

/** The outline of the selected layer, over the canvas it is drawn on. */
export function SelectionBox({ asset, sel, tick }: { asset: SheetAsset; sel: Sel; tick: unknown }) {
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const root = rootOf(asset.id), canvas = root?.closest('.st-canvas');
      const el = sel && root?.querySelector<HTMLElement>(sel.kind === 'image' ? `[data-override-image="${CSS.escape(sel.id)}"], [data-figma="${CSS.escape(sel.id)}"]` : `[data-figma="${CSS.escape(sel.id)}"]`);
      if (!el || !canvas) { setBox(null); return; }
      const r = (sel!.kind === 'text' ? el.firstElementChild ?? el : el).getBoundingClientRect(), c = canvas.getBoundingClientRect();
      setBox({ left: r.left - c.left, top: r.top - c.top, width: r.width, height: r.height });
    }, 60);
    return () => clearTimeout(t);
  }, [asset.id, sel, tick]);
  return box && <div aria-hidden style={{ position: 'absolute', ...box, outline: '2px solid #1b6ef3', pointerEvents: 'none', zIndex: 30 }} />;
}

/** The left panel: every line of copy on the asset, each retyped in place. A text clicked on the asset is the one focused. */
export function ModelCopy({ sheet, asset, setSheet, sel, select }: { sheet: Sheet; asset: SheetAsset; setSheet: SetSheet; sel: Sel; select: (s: Sel) => void }) {
  const entry = sheet.edits.model![asset.id], data = useCapture(entry.slug), mine = sheet.edits.modelEdits?.[asset.id];
  const over = drawnOf(sheet, asset)!;
  const [ids, setIds] = useState<string[]>([]);
  // Read off the drawn asset (its hidden and emptied lines are not on it), once it has laid out.
  const sig = JSON.stringify([over.text, over.hidden]);
  useEffect(() => {
    const t = setTimeout(() => {
      const root = rootOf(asset.id);
      setIds([...root?.querySelectorAll<HTMLElement>('[data-figma-text]') ?? []].filter(e => e.textContent?.trim()).map(e => e.dataset.figma!));
    }, 120);
    return () => clearTimeout(t);
  }, [asset.id, entry.slug, data, sig]);
  useEffect(() => {
    if (sel?.kind !== 'text') return;
    const f = document.querySelector<HTMLTextAreaElement>(`[data-mfield="${CSS.escape(sel.id)}"]`);
    f?.scrollIntoView({ block: 'nearest' }); f?.focus({ preventScroll: true });
  }, [sel]);
  if (!data) return <p className="st-quiet">Opening the design…</p>;
  const idx = indexOf(data);
  return <>{ids.length ? ids.map(id => {
    const n = idx.get(id), value = over.text?.[id] ?? n?.characters ?? '', edited = !!mine?.text && id in mine.text;
    return <label key={id} className={`st-field${sel?.kind === 'text' && sel.id === id ? ' is-picked' : ''}`}>
      <span className="st-field-head">{(n?.name ?? 'Text').replace(/\s+/g, ' ').slice(0, 40)}
        {edited && <button type="button" className="st-link" onClick={() => edit(setSheet, asset.id, m => ({ ...m, text: Object.fromEntries(Object.entries(m.text ?? {}).filter(([k]) => k !== id)) }))}>Restore</button>}</span>
      <textarea data-mfield={id} rows={Math.min(6, Math.max(1, value.split('\n').length, Math.ceil(value.length / 32)))} value={value}
        onFocus={() => select({ kind: 'text', id })}
        onChange={e => edit(setSheet, asset.id, m => ({ ...m, text: { ...m.text, [id]: e.target.value } }))} />
    </label>;
  }) : <p className="st-quiet">Nothing from the brief on this one.</p>}</>;
}

/** The right panel: the selected layer's tools, and the layers hidden. */
export function ModelPanel({ sheet, asset, setSheet, sel, select, library }: { sheet: Sheet; asset: SheetAsset; setSheet: SetSheet; sel: Sel; select: (s: Sel) => void; library: UserMedia[] }) {
  const entry = sheet.edits.model![asset.id], data = useCapture(entry.slug), mine = sheet.edits.modelEdits?.[asset.id];
  const over = drawnOf(sheet, asset)!;
  const files = useMemo(() => library.filter(m => (sheet.media ?? []).includes(m.id) && (m.kind === 'photo' || m.kind === 'product')), [library, sheet.media]);
  const idx = data ? indexOf(data) : null;
  const name = (id: string) => (idx?.get(id)?.name ?? id).replace(/\s+/g, ' ').slice(0, 40);
  const hidden = Object.entries(over.hidden ?? {}).filter(([id, v]) => v && idx?.get(id)).map(([id]) => id);
  // Only what is worth showing again: a layer with words or a picture of its own (not the frames and bars hidden around them).
  const worth = (id: string) => { const n = idx!.get(id)!; return (n.type === 'TEXT' && !!n.characters?.trim()) || hasPicture(n); };
  const img = sel?.kind === 'image' ? over.image?.[sel.id] : undefined;
  const set = (m: (e: ModelEdits) => ModelEdits) => edit(setSheet, asset.id, m);
  const patch = (id: string, p: Partial<ImageOverride>) => set(m => ({ ...m, image: { ...m.image, [id]: { ...m.image?.[id], ...p } } }));
  const hide = (id: string, on: boolean) => set(m => ({ ...m, hidden: { ...m.hidden, [id]: on } }));
  const touched = (id: string) => !!(mine?.text?.[id] !== undefined || mine?.image?.[id] || mine?.hidden?.[id] !== undefined);
  return <>
    {!sel && <p className="st-quiet">Click a line of copy or a picture on the asset to change it. Drag a picture to move it inside its frame.</p>}
    {sel && <>
      <h3>{sel.kind === 'text' ? 'Text' : 'Picture'} · {name(sel.id)}</h3>
      {sel.kind === 'text' && <p className="st-quiet">Retype it in Copy on the left.</p>}
      {sel.kind === 'image' && <>
        {img ? <div style={{ display: 'grid', gap: 6 }}>
          <ImageControls img={img} patch={p => patch(sel.id, p)} reset={() => set(m => ({ ...m, image: { ...m.image, [sel.id]: Object.fromEntries(Object.entries(m.image?.[sel.id] ?? {}).filter(([k]) => !['rotate', 'zoom', 'pan', 'upright'].includes(k))) } }))} />
          <span className="st-quiet">Drag on the asset to pan · the picture stays inside its frame</span>
        </div> : <p className="st-quiet">The template&rsquo;s own picture. Swap it for one of the campaign&rsquo;s files to move or turn it.</p>}
        <h4>Swap picture</h4>
        {files.length ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {files.map(f => <button key={f.id} type="button" title={f.name} onClick={() => patch(sel.id, { src: f.file, fit: img?.fit ?? 'cover', cut: undefined })}
            style={{ width: 56, height: 56, padding: 0, border: img?.src === f.file ? '2px solid #1b6ef3' : '1px solid #ccc', borderRadius: 4, background: `#eee url("${f.file}") center / cover`, cursor: 'pointer' }} />)}
        </div> : <p className="st-quiet">The campaign has no pictures of its own.</p>}
      </>}
      <div className="st-picked">
        <button onClick={() => { hide(sel.id, true); select(null); }}>Hide</button>
        {touched(sel.id) && <button onClick={() => set(m => restoreLayer(m, sel.id))}>Restore</button>}
        <button onClick={() => select(null)}>Done</button>
      </div>
    </>}
    {idx && hidden.filter(worth).length > 0 && <details className="st-more"><summary>Hidden layers ({hidden.filter(worth).length})</summary>
      {hidden.filter(worth).map(id => <div key={id} className="st-row"><span className="st-quiet">{name(id)}{idx.get(id)!.type === 'TEXT' ? `: ${(idx.get(id)!.characters ?? '').slice(0, 24)}` : ''}</span>
        <button className="st-link" onClick={() => hide(id, false)}>Show</button></div>)}
    </details>}
  </>;
}

/** The asset's review (review.ts) on its drawn page: a score, collapsed, and "needs review" when anything is flagged; open, each flag's word and detail. */
export function ModelReview({ sheet, asset }: { sheet: Sheet; asset: SheetAsset }) {
  const entry = sheet.edits.model?.[asset.id], mine = sheet.edits.modelEdits?.[asset.id];
  const [review, setReview] = useState<Review | null>(null);
  const run = useRef(0);
  const sig = JSON.stringify([entry?.at, mine]);
  useEffect(() => {
    if (!entry) return;
    const me = ++run.current;
    const over = mergeOver(entry.over, mine);
    const go = async () => {
      const root = rootOf(asset.id);
      if (!root) return;
      // Only this asset's drawn page: the review's queries read from `document`, here its own frame.
      const scope = { body: document.body, querySelector: (s: string) => root.querySelector(s), querySelectorAll: (s: string) => root.querySelectorAll(s) };
      const measured = await (new Function('document', `return ${reviewInPage([...new Set([...Object.keys(entry.over.text ?? {}), ...Object.keys(mine?.text ?? {})])])}`)(scope) as Promise<Flag[]>);
      if (me === run.current) setReview(scoreOf([...measured, ...reviewFromAssembly(entry.needs, over)]));
    };
    // Once it has laid out: fonts in, pictures placed (their work counted by `__cutting`).
    const t = setTimeout(async () => {
      await document.fonts.ready;
      const until = Date.now() + 15000;
      while ((globalThis as { __cutting?: number }).__cutting && Date.now() < until) await new Promise(r => setTimeout(r, 100));
      await new Promise(r => setTimeout(r, 300));
      await go().catch(() => {});
    }, 700);
    return () => clearTimeout(t);
  }, [asset.id, sig]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!entry) return null;
  if (!review) return <span className="st-quiet st-review">Reviewing…</span>;
  return <details className="st-review" data-review-score={review.score}>
    <summary>{review.score}{review.flags.length ? ' · needs review' : ''}</summary>
    {review.flags.length > 0 && <ul>{review.flags.map((f, i) => <li key={i}><b>{f.word}</b> {f.detail}</li>)}</ul>}
  </details>;
}
