/** Fine-tune: the precise pass, every asset of the campaign by type, in tabs.
 *  Move by X/Y, pick several (shift-click, or Select an area) and align
 *  them, recolour and size backgrounds, a grid to line things up, Reset an
 *  asset; each asset confirmed here as in Build, so a campaign can go from
 *  the overview straight to Fine-tune and back to export. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { compose } from '../model/compose';
import { resolveBrief, sendsOf } from '../sheet/build';
import { One } from '../render/One';
import { useEdits } from '../edit/store';
import { PicturePanel } from '../edit/Picture';
import { Swatches, SizeRow, PositionRow, GroupRow } from '../edit/Controls';
import { MediaControls } from '../edit/Media';
import { Marquee } from '../edit/Marquee';
import { isMediaSlot } from '../model/media';
import type { templateById } from '../templates/registry';
import type { specById } from '../templates/spec';
import type { Sheet, SheetAsset } from '../sheet/types';
import { nameOf, statusOf, confirming } from './assets';

export function FineTune({ formats, sheet, setSheet, template, outlook, onClose }: {
  formats: string[]; sheet: Sheet; setSheet: (f: (s: Sheet | null) => Sheet | null) => void;
  template: NonNullable<ReturnType<typeof templateById>>; outlook: NonNullable<ReturnType<typeof specById>>;
  onClose: () => void;
}) {
  const api = useEdits();
  const [tab, setTab] = useState(() => formats.find(f => sheet.assets.some(a => a.format === f && statusOf(sheet, a) !== 'done')) ?? formats[0]);
  const list = sheet.assets.filter(a => a.format === tab);
  const doc = useMemo(() => compose(sheet.brief.text, sendsOf(sheet), resolveBrief(sheet.brief.text, sheet.brief.html, sheet.brief.ai)),
    [sheet]);

  // Each asset fits the pane's width; zoom scales them all.
  const pane = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(800);
  useLayoutEffect(() => {
    const el = pane.current; if (!el) return;
    const fit = () => setRoom(el.clientWidth - 64);
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  const [zoom, setZoom] = useState(1);
  const [boxSelect, setBoxSelect] = useState(false);
  const [grid, setGrid] = useState(0);
  // Another tab: nothing picked.
  useEffect(() => { api.select(null); api.clearGroup(); }, [tab]);

  const confirm = (assets: SheetAsset[]) => setSheet(s => s && confirming(s, assets));
  // Resetting an asset asks twice.
  const [resetting, setResetting] = useState<string | null>(null);
  const reset = (a: SheetAsset) => setSheet(s => s && ({ ...s, updatedAt: new Date().toISOString(),
    edits: Object.fromEntries(Object.entries(s.edits).map(([k, m]) => [k,
      m && typeof m === 'object' && !Array.isArray(m)
        ? Object.fromEntries(Object.entries(m).filter(([id]) => !(id === a.id || id.startsWith(`${a.id}/`) || id.startsWith(`${a.id}~`))))
        : m])) as Sheet['edits'] }));

  const picked = api.selected;
  const kind = !picked ? null : picked.endsWith('/photo') || /\/pic$|\/el\//.test(picked)
    || document.querySelector(`[data-id="${CSS.escape(picked)}"]`)?.matches('.pic:not(.media)') ? 'photo'
    : /\/fill$/.test(picked) ? 'shape' : isMediaSlot(picked) ? 'media' : 'text';
  const done = (f: string) => sheet.assets.filter(a => a.format === f && statusOf(sheet, a) === 'done').length;
  const count = (f: string) => sheet.assets.filter(a => a.format === f).length;

  return <div className="st-sheet st-fine" role="dialog" aria-label="Fine-tune">
    <header className="st-bar">
      <button className="st-link" onClick={onClose}>‹ Overview</button>
      <h2>Fine-tune</h2>
      <nav className="st-tabs">
        {formats.map(f => <button key={f} className={`${f === tab ? 'is-on' : ''}${done(f) === count(f) ? ' is-done' : ''}`}
          onClick={() => setTab(f)}>{nameOf(f)} <small>{done(f)}/{count(f)}</small></button>)}
      </nav>
    </header>
    <div className="st-fine-body">
      <section className="st-stage" ref={pane}>
        <div className="st-zoom" role="group" aria-label="Zoom">
          <button onClick={() => setZoom(z => Math.max(0.2, Math.round(z / 1.25 * 100) / 100))} aria-label="Zoom out">−</button>
          <button className="st-zoom-k" onClick={() => setZoom(1)} title="Fit to width">{Math.round(zoom * 100)}%</button>
          <button onClick={() => setZoom(z => Math.min(4, Math.round(z * 1.25 * 100) / 100))} aria-label="Zoom in">+</button>
          <span className="st-zoom-sep" />
          <button className={boxSelect ? 'is-on' : ''} onClick={() => setBoxSelect(v => !v)} title="Drag over an asset to select several things">Select</button>
          <button className={grid ? 'is-on' : ''} onClick={() => setGrid(g => g ? 0 : 12)} title="A grid over the assets">Grid</button>
          {grid > 0 && <>
            <button onClick={() => setGrid(g => Math.max(4, g - 4))} aria-label="Fewer grid lines">−</button>
            <button onClick={() => setGrid(g => Math.min(48, g + 4))} aria-label="More grid lines">+</button>
          </>}
        </div>
        {list.map(a => {
          const k = Math.min(1, room / a.size[0]) * zoom, status = statusOf(sheet, a);
          return <article key={a.id} className="st-fine-asset">
            <header>
              <b>{a.label}</b>
              <span className={`st-state is-${status}`}>{status === 'done' ? 'Confirmed' : status === 'changed' ? 'Changed since confirming' : 'Not confirmed'}</span>
              <button className="st-link" onClick={() => { if (resetting === a.id) { reset(a); setResetting(null); } else setResetting(a.id); }}
                onBlur={() => setResetting(null)}>{resetting === a.id ? 'Click again to reset' : 'Reset'}</button>
              <button className="st-go" onClick={() => confirm([a])} disabled={status === 'done'}>{status === 'done' ? 'Confirmed' : 'Confirm'}</button>
            </header>
            {/* The asset at its zoom (CSS zoom, as the editing tools measure it), the grid and box select over it. */}
            <div className="col st-canvas" style={{ width: a.size[0] * k }}>
              <div className="scaler" style={{ '--z': k, width: a.size[0] } as React.CSSProperties}>
                <One asset={a} doc={doc} template={template} outlook={outlook} />
              </div>
              {grid > 0 && <div className="st-grid" aria-hidden style={{ backgroundSize: `${a.size[0] / grid * k}px ${a.size[0] / grid * k}px` }} />}
              <Marquee active={boxSelect} />
            </div>
          </article>;
        })}
      </section>
      <aside className="st-edit panel">
        {api.selectedGroup.length > 0 ? <GroupRow /> : <>
          {!picked && <p className="st-quiet">Click anything on an asset to fine-tune it. Shift-click, or Select an area, to line several up.</p>}
          {picked && kind !== 'photo' && <h3>{kind === 'media' ? 'Logo or graphic' : kind === 'shape' ? 'Background' : 'Text'}</h3>}
          {kind === 'photo' && <PicturePanel id={picked!} />}
          {kind === 'media' && <MediaControls id={picked!} />}
          {(kind === 'text' || kind === 'shape') && <>
            <h4>Colour</h4><Swatches id={picked!} type={kind === 'text'} />
            <h4>Size</h4><SizeRow id={picked!} />
            <h4>Position</h4><PositionRow id={picked!} /></>}
          {picked && <div className="st-picked">
            <button onClick={() => api.reset(picked)}>Reset</button>
            <button onClick={() => api.select(null)}>Done</button>
          </div>}
        </>}
      </aside>
    </div>
    <footer className="st-bar st-bottom">
      <span className="st-quiet">{done(tab)} of {count(tab)} confirmed</span>
      <button className="st-primary" disabled={done(tab) === count(tab)}
        onClick={() => confirm(list.filter(a => statusOf(sheet, a) !== 'done'))}>Confirm all {nameOf(tab).toLowerCase()}</button>
    </footer>
  </div>;
}
