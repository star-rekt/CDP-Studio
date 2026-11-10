/** The position check itself, shared by every page that runs one (Flash on
 *  5181 /positions.html, Bump on 5182): render a target with its Figma
 *  frame's own copy, measure every mapped layer's box off the page, and
 *  compare it with Figma's. Read-only edit state; no session is touched.
 *  window.__positions holds the rows for scripts/check-positions.mjs. */
import { useEffect, useRef, useState } from 'react';
import { Ctx, EMPTY, type Api } from '../../src/edit/store';
import type { FigmaLayout } from '../../src/render/figma/layout';

/** `prefix` is the ids' part before each map key; `origin` is where the
 *  frame's top left sits on the sheet, when it isn't the sheet's (a brand
 *  strip that is its own frame under a hero). */
export type Target = { slug: string; layout: FigmaLayout; map: Record<string, string>;
  prefix: string; render: () => React.ReactNode; origin?: [number, number];
  /** Measure from this `[data-frame]` block's top left (a body section) rather than the sheet's. */
  frame?: string };

export type Row = { target: string; layer: string; figma: string; hidden?: boolean; missing?: boolean;
  dx: number; dy: number; dw: number; dh: number; off: number; note?: string };
declare global { interface Window { __positions?: Row[]; __positionsDone?: boolean } }

const noop = () => {};
const API = { edits: EMPTY, mode: 'preview', selected: null, selectedGroup: [], library: [],
  select: noop, toggleGroup: noop, addToGroup: noop, setGroup: noop, clearGroup: noop, setText: noop,
  nudge: noop, resize: noop, setPic: noop, setPaint: noop, reset: noop, resetAll: noop,
  addLibrary: async () => { throw new Error('read only'); }, retagLibrary: async () => {}, removeLibrary: async () => {},
  addGraphic: () => '', removeGraphic: noop, addCustomText: () => '', removeCustomText: noop, setCustomBackground: noop,
} as unknown as Api;

/** Chrome and Figma lay the same font out a little differently -- up to
 *  ~0.6% of a run's width on these boards -- so a few px is text engine, not
 *  placement. Shared with scripts/check-positions.mjs. */
export const TOLERANCE = 4;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Each mapped layer's offset from Figma, and where the frame's top left
 *  sits on the sheet (its `origin`, plus its block's position if it has one). */
function measure(t: Target, sheet: HTMLElement): { rows: Row[]; origin: [number, number] } {
  const s = sheet.getBoundingClientRect(), k = sheet.offsetWidth / s.width;
  const block = t.frame ? sheet.querySelector(`[data-frame="${t.frame}"]`)?.getBoundingClientRect() : undefined;
  const ox = (t.origin?.[0] ?? 0) + (block ? (block.left - s.left) * k : 0);
  const oy = (t.origin?.[1] ?? 0) + (block ? (block.top - s.top) * k : 0);
  const rows = Object.entries(t.map).map(([part, fid]) => {
    const f = t.layout.layers[fid];
    const el = sheet.querySelector(`[data-id="${CSS.escape(`${t.prefix}/${part}`)}"]`);
    // Per-character styling in Figma (a tightened space) that an editable run can't carry.
    const runs = f.text?.runs?.map(r => `"${f.text!.chars.slice(r.from, r.to)}" at ${r.from}: ${
      Object.entries(r.style).map(([k, v]) => `${k} ${v}`).join(', ')}`).join('; ');
    const base = { target: t.slug, layer: part, figma: fid, ...(runs ? { note: `Figma styles ${runs}` } : null) };
    if (!f.visible) return { ...base, hidden: true, dx: 0, dy: 0, dw: 0, dh: 0, off: 0 };
    if (!el) return { ...base, missing: true, dx: 0, dy: 0, dw: 0, dh: 0, off: Infinity };
    const r = el.getBoundingClientRect();
    const dx = r1((r.left - s.left) * k - ox - f.x), dy = r1((r.top - s.top) * k - oy - f.y);
    // A tracked-out run's CSS box holds its trailing letter space; Figma's ends at the glyph.
    const trailing = f.text && f.text.letterSpacing > 0 ? f.text.letterSpacing : 0;
    const dw = r1(r.width * k - f.w - trailing), dh = r1(r.height * k - f.h);
    // A fixed-width Figma text box is wider than its text: only the edge the
    // text is aligned to (and its top and foot) can be held to it.
    if (f.text && f.text.resize !== 'WIDTH_AND_HEIGHT') {
      const align = f.text.align;
      const across = align === 'RIGHT' ? Math.abs(dx + dw) : align === 'CENTER' ? Math.abs(dx + dw / 2) : Math.abs(dx);
      // A box fixed in height too (NONE) holds its text by its vertical alignment.
      const valign = f.text.valign;
      const down = f.text.resize !== 'NONE' ? Math.max(Math.abs(dy), Math.abs(dy + dh))
        : valign === 'BOTTOM' ? Math.abs(dy + dh) : valign === 'CENTER' ? Math.abs(dy + dh / 2) : Math.abs(dy);
      return { ...base, dx, dy, dw, dh, off: Math.max(across, down),
        note: [base.note, `fixed-width ${align.toLowerCase()} box in Figma: width not compared`].filter(Boolean).join('; ') };
    }
    return { ...base, dx, dy, dw, dh, off: Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dx + dw), Math.abs(dy + dh)) };
  });
  return { rows, origin: [ox, oy] };
}

/** One target: its render with the Figma render over it, and the table.
 *  `total` is how many targets the page has (for __positionsDone);
 *  `figmaSrc` where that page serves each frame's Figma render. */
export function Check({ t, total, figmaSrc = slug => `/figma/${slug}.png` }: {
  t: Target; total: number; figmaSrc?: (slug: string) => string;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [fade, setFade] = useState(0.5);
  const [[ox, oy], setOrigin] = useState<[number, number]>(t.origin ?? [0, 0]);
  useEffect(() => {
    void document.fonts.ready.then(() => setTimeout(() => {
      const { rows: found, origin } = measure(t, sheet.current!.querySelector('.sheet') as HTMLElement);
      setRows(found);
      setOrigin(origin);
      window.__positions = [...(window.__positions ?? []), ...found];
      window.__positionsDone = new Set(window.__positions.map(r => r.target)).size === total;
    }, 500));
  }, [t]);
  const [w, h] = t.layout.size;
  return <section>
    <h2>{t.slug} <small>{t.layout.source.name} · {t.layout.source.node}</small></h2>
    <label>Figma render <input type="range" min={0} max={1} step={0.05} value={fade}
      onChange={e => setFade(+e.target.value)} /> {Math.round(fade * 100)}%</label>
    <div className="stage" style={{ width: w + ox, minHeight: h + oy }}>
      <div ref={sheet}><Ctx.Provider value={API}>{t.render()}</Ctx.Provider></div>
      <img src={figmaSrc(t.slug)} alt="" style={{ opacity: fade, width: w, height: h, left: ox, top: oy }} />
      {Object.entries(t.map).map(([part, fid]) => {
        const f = t.layout.layers[fid];
        return f.visible && <i key={part} className="fig" style={{ left: ox + f.x, top: oy + f.y, width: f.w, height: f.h }} />;
      })}
      {rows?.filter(r => !r.hidden && !r.missing).map(r => {
        const f = t.layout.layers[r.figma];
        return <i key={r.layer} className="ours" style={{ left: ox + f.x + r.dx, top: oy + f.y + r.dy, width: f.w + r.dw, height: f.h + r.dh }} />;
      })}
    </div>
    {rows && <table><thead><tr><th>layer</th><th>Δx</th><th>Δy</th><th>Δw</th><th>Δh</th><th>worst edge</th><th>note</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.layer} className={r.hidden ? 'hidden' : r.off > TOLERANCE ? 'bad' : 'ok'}>
        <td>{r.layer}</td>
        {r.hidden ? <td colSpan={5}>hidden in Figma</td> : r.missing ? <td colSpan={5}>not on the page</td>
          : <><td>{r.dx}</td><td>{r.dy}</td><td>{r.dw}</td><td>{r.dh}</td><td>{r1(r.off)}px</td></>}
        <td style={{ textAlign: 'left' }}>{r.note}</td>
      </tr>)}</tbody></table>}
  </section>;
}

