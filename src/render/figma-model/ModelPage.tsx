/** A captured Figma frame on its own page (`?model=<slug>`): what the Figma-model renderer draws,
 *  for a screenshot scored against Figma's own render (scripts/figma-model-score.mjs). */
import { useEffect, useRef, useState } from 'react';
import { ImageControls, startPan, withoutEdits, wheelZoom } from './ImageEdit';
import { FigmaModel, type Captured, type ImageOverride, type Overrides } from './FigmaModel';

const DATA = import.meta.glob<{ default: Captured }>('./data/*.json');

/** `run`: a brief assembled into it (public/figma-model/<slug>/runs/<run>.json, scripts/figma-model-brief.mts). */
export default function ModelPage({ slug, run, edit }: { slug: string; run?: string | null; edit?: boolean }) {
  const [data, setData] = useState<Captured | null>(null), [err, setErr] = useState('');
  const [over, setOver] = useState<Overrides | null>(run ? null : {});
  const whole = useRef<Record<string, unknown>>({});
  useEffect(() => { if (run) void fetch(`/figma-model/${slug}/runs/${run}.json`).then(r => r.json()).then(j => { whole.current = j; setOver(j.over); }, () => setOver({})); }, [slug, run]);
  useEffect(() => {
    const load = DATA[`./data/${slug}.json`];
    if (!load) { setErr(`no captured frame ${slug}`); document.documentElement.dataset.shot = 'failed'; return; }
    void load().then(m => setData(m.default));
  }, [slug]);
  useEffect(() => {
    if (!data || !over) return;
    // Ready once fonts are in: the screenshotter then waits for the images (server/shot.ts).
    void document.fonts.ready.then(() => requestAnimationFrame(() => { document.documentElement.dataset.shot = 'ready'; }));
  }, [data, over]);
  if (err) return <pre style={{ padding: 24 }}>{err}</pre>;
  if (!data || !over) return <pre style={{ padding: 24 }}>opening…</pre>;
  const page = <FigmaModel data={data} over={over} />;
  return edit && run ? <Editor over={over} setOver={setOver} save={() => fetch(`/api/figma-model/${slug}/runs/${run}`, { method: 'PUT', body: JSON.stringify({ ...whole.current, over }) }).then(r => r.ok)}>{page}</Editor> : page;
}

/** Edit mode (`&edit=1`): click an overridden picture, drag to pan, wheel or slider to zoom, slider to turn it, Save writes the run back. */
function Editor({ over, setOver, save, children }: { over: Overrides; setOver: (o: Overrides) => void; save: () => Promise<boolean>; children: React.ReactNode }) {
  const [sel, setSel] = useState<string | null>(null), [rect, setRect] = useState<DOMRect | null>(null), [note, setNote] = useState('');
  const img = sel ? over.image?.[sel] : undefined;
  const layer = () => sel ? document.querySelector<HTMLElement>(`[data-override-image="${sel}"]`) : null;
  const patch = (p: Partial<ImageOverride>) => { if (sel && img) setOver({ ...over, image: { ...over.image, [sel]: { ...img, ...p } } }); setNote(''); };
  const reset = () => { if (sel && img) setOver({ ...over, image: { ...over.image, [sel]: withoutEdits(img) } }); };
  useEffect(() => { const el = layer(); if (el) setRect(el.getBoundingClientRect()); else setRect(null); }, [sel, over]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-editor-ui]')) return;
    // The topmost (smallest) overridden picture under the pointer; layers take no pointer events themselves.
    const hit = [...document.querySelectorAll<HTMLElement>('[data-override-image]')].map(el => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)
      .sort((a, b) => a.r.width * a.r.height - b.r.width * b.r.height)[0];
    if (!hit) { setSel(null); return; }
    const id = hit.el.dataset.overrideImage!; setSel(id); e.preventDefault();
    const cur = over.image?.[id]; if (!cur) return;
    // The screen's drag turned back into the layer's own px (the turns of the layer and its ancestors, as Picture's crop does).
    startPan(hit.el, e, cur, pan => setOver({ ...over, image: { ...over.image, [id]: { ...cur, pan } } }));
  };
  const wheel = (e: React.WheelEvent) => { if (img) patch({ zoom: wheelZoom(img, e.deltaY) }); };
  const box: React.CSSProperties = { position: 'fixed', zIndex: 99999, font: '12px system-ui', background: '#fff', color: '#111', border: '1px solid #999', borderRadius: 6, padding: 8, display: 'grid', gap: 6, width: 220,
    left: Math.max(8, Math.min(window.innerWidth - 232, rect ? rect.left : 8)), top: Math.max(8, Math.min(window.innerHeight - 190, rect ? rect.bottom + 8 : 8)) };
  return <div onPointerDown={down} onWheel={wheel} style={{ cursor: 'crosshair' }}>
    {children}
    {rect && <div style={{ position: 'fixed', left: rect.left, top: rect.top, width: rect.width, height: rect.height, outline: '2px solid #1b6ef3', pointerEvents: 'none', zIndex: 99998 }} />}
    {img && <div data-editor-ui style={box}>
      <ImageControls img={img} patch={patch} reset={reset}>
        <button onClick={() => void save().then(ok => setNote(ok ? 'Saved' : 'Save failed (restart the server?)'))}>Save</button>
      </ImageControls>
      <span>{note || 'Drag to pan · scroll to zoom'}</span>
    </div>}
  </div>;
}
