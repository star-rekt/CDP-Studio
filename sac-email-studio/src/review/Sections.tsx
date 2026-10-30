/** An email's sections (Named Sale): shown or hidden, dragged into order, each
 *  in the style of any design's section of its kind, and any section added.
 *  Sections stay inside their template: these are Named Sale's own. Only the
 *  content sections are offered; the banner, nav, hero, copy and footer stay
 *  as the design has them. */
import { useState } from 'react';
import type { EmailPart, SheetAsset } from '../sheet/types';
import { DESIGNS, type SectionKind } from '../render/templates/named-sale/designs';
import { ownParts, sectionOf, sectionName, SECTION_NAMES } from '../render/templates/named-sale/sections';

/** Every email design's sections, as parts to take ("design-4", its 2nd). */
const LIBRARY = DESIGNS.filter(d => d.format === 'email-body')
  .flatMap(d => (d.sections ?? []).map((s, section) => ({ design: d.id, section, s })));
const KINDS: SectionKind[] = ['products', 'brands', 'categories', 'buttons'];
/** Each look once (designs drawing the same section, words and photos aside,
 *  share one): the first design's, numbered as a style of its kind. */
const STYLES = LIBRARY.filter((x, i) => KINDS.includes(x.s.kind)
  && LIBRARY.findIndex(y => y.s.kind === x.s.kind && y.s.look === x.s.look) === i)
  .map((x, _, all) => ({ ...x, style: all.filter(y => y.s.kind === x.s.kind).indexOf(x) + 1 }));
const styleOf = (s: { kind: SectionKind; look: string }) => STYLES.find(x => x.s.kind === s.kind && x.s.look === s.look);
const ref = (p: { design: string; section: number }) => `${p.design}:${p.section}`;
const newKey = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export const hasSections = (templateId: string, format: string) =>
  templateId === 'named_sale' && format === 'email-body' && LIBRARY.length > 0;

export function Sections({ asset, design, setParts, show }: { asset: SheetAsset; design: string;
  setParts: (parts: EmailPart[] | undefined) => void;
  /** Bring the email's section at this height into view. */
  show: (top: number) => void }) {
  const parts = asset.parts ?? ownParts(design);
  const [open, setOpen] = useState<number | null>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  // The email's own design's section keeps the email's edits; any other, or a
  // second copy of one, gets a key of its own.
  const keyFor = (p: { design: string; section: number }, list: EmailPart[]) =>
    p.design === design && !list.some(x => x.key === '' && ref(x) === ref(p)) ? '' : newKey();
  const set = (next: EmailPart[]) => setParts(next);
  // A style the email's own design draws too is taken from its own design.
  const own = (p: { design: string; section: number }) => {
    const x = sectionOf({ ...p, key: '' });
    const i = DESIGNS.find(d => d.format === 'email-body' && d.id === design)?.sections
      ?.findIndex(y => x && y.kind === x.kind && y.look === x.look) ?? -1;
    return i >= 0 ? { design, section: i } : p;
  };
  const move = (from: number, to: number) => {
    const next = [...parts], [p] = next.splice(from, 1); next.splice(to, 0, p); set(next);
  };
  const restyle = (i: number, value: string) => {
    const [d, n] = value.split(':'), rest = parts.filter((_, j) => j !== i);
    const p = own({ design: d, section: Number(n) });
    set(parts.map((x, j) => j === i ? { ...p, key: keyFor(p, rest) } : x));
  };
  const add = (value: string) => {
    const [d, n] = value.split(':'), p = own({ design: d, section: Number(n) });
    // In above the category buttons and footer at the bottom (category buttons above the footer).
    const below = sectionOf({ ...p, key: '' })?.kind === 'buttons' ? ['footer'] : ['buttons', 'footer'];
    let at = parts.length;
    while (at > 0 && below.includes(sectionOf(parts[at - 1])?.kind ?? '')) at--;
    const next = [...parts]; next.splice(at, 0, { ...p, key: keyFor(p, parts) }); set(next); setOpen(at);
    setTimeout(() => show(topOf(next, at)), 300);
  };
  // Where a section starts in the email: the shown sections above it, stacked.
  const topOf = (list: EmailPart[], i: number) =>
    list.slice(0, i).reduce((y, x) => y + (x.off ? 0 : sectionOf(x)?.height ?? 0), 0);

  return <>
    <ol className="rv-sections">
      {parts.map((p, i) => {
        const s = sectionOf(p);
        if (!s || !KINDS.includes(s.kind)) return null;
        return <li key={p.key || ref(p)} draggable className={`${p.off ? 'is-off' : ''}${dragged === i ? ' is-dragged' : ''}`}
          onDragStart={e => { setDragged(i); e.dataTransfer.effectAllowed = 'move'; }}
          onDragEnd={() => setDragged(null)}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); if (dragged !== null && dragged !== i) move(dragged, i); setDragged(null); }}>
          <div className="rv-sec-row">
            <span className="rv-grip" aria-hidden>⋮⋮</span>
            <input type="checkbox" checked={!p.off} title={p.off ? 'Show' : 'Hide'}
              onChange={() => set(parts.map((x, j) => j === i ? { ...x, off: x.off ? undefined : true } : x))} />
            <button className="rv-sec-name" onClick={() => { setOpen(open === i ? null : i); if (!p.off) show(topOf(parts, i)); }} title={sectionName(s)}>
              {sectionName(s)}
            </button>
          </div>
          {open === i && <div className="rv-sec-more">
            <select value={ref(styleOf(s) ?? p)} onChange={e => restyle(i, e.target.value)} aria-label="Style">
              {STYLES.filter(x => x.s.kind === s.kind).map(x =>
                <option key={ref(x)} value={ref(x)}>Style {x.style}</option>)}
            </select>
            <button className="rv-link" onClick={() => { set(parts.filter((_, j) => j !== i)); setOpen(null); }}>Remove</button>
          </div>}
        </li>;
      })}
    </ol>
    <div className="rv-sec-foot">
      <select value="" onChange={e => e.target.value && add(e.target.value)} aria-label="Add section">
        <option value="">+ Add section</option>
        {KINDS.filter(k => STYLES.some(x => x.s.kind === k)).map(k =>
          <optgroup key={k} label={SECTION_NAMES[k]}>
            {STYLES.filter(x => x.s.kind === k).map(x =>
              <option key={ref(x)} value={ref(x)}>{STYLES.filter(y => y.s.kind === k).length > 1 ? `${SECTION_NAMES[k]} · Style ${x.style}` : SECTION_NAMES[k]}</option>)}
          </optgroup>)}
      </select>
      {asset.parts && <button className="rv-link" onClick={() => { setParts(undefined); setOpen(null); }}>Reset to design</button>}
    </div>
  </>;
}
