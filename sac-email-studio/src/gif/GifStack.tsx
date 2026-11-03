/** A GIF slot's layers: what's behind (a picture, or another GIF filling the
 *  slot and looping on its own), then the GIF in its own box. Picked in Build,
 *  the box can be dragged to move it and by a corner to size it, snapping to
 *  the slot's edges and centre. */
import { GifSlot } from './GifSlot';
import { WHOLE, type GifBox, type GifRecipe } from './recipe';

const SNAP = 0.02, LEAST = 0.1;
// The slot's edges and centre, for a box edge or its middle to land on.
const snap = (v: number) => [0, 0.5, 1].find(s => Math.abs(v - s) < SNAP) ?? v;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pct = (v: number) => `${v * 100}%`;

type Corner = 'nw' | 'ne' | 'sw' | 'se';

export function GifStack({ gif, editing, onBox }: { gif: GifRecipe; editing: boolean; onBox: (box: GifBox) => void }) {
  const b = gif.box ?? WHOLE;

  // Fractions of the slot from the pointer, whatever the canvas zoom: the
  // slot's own on-screen rect is the measure.
  const drag = (e: React.MouseEvent, corner?: Corner) => {
    e.stopPropagation(); e.preventDefault();
    const slot = (e.currentTarget as HTMLElement).closest('.pic')!.getBoundingClientRect();
    const x0 = e.clientX, y0 = e.clientY, from = b;
    const onMove = (m: MouseEvent) => {
      const dx = (m.clientX - x0) / slot.width, dy = (m.clientY - y0) / slot.height;
      if (!corner) {
        // Moving: the box's left, centre or right edge lands on the slot's.
        const x = clamp(from.x + dx, 0, 1 - from.w), y = clamp(from.y + dy, 0, 1 - from.h);
        const sx = [snap(x), snap(x + from.w / 2) - from.w / 2, snap(x + from.w) - from.w].find(v => v !== x) ?? x;
        const sy = [snap(y), snap(y + from.h / 2) - from.h / 2, snap(y + from.h) - from.h].find(v => v !== y) ?? y;
        return onBox({ ...from, x: sx, y: sy });
      }
      // Sizing from a corner: the opposite corner stays put.
      let { x, y, w, h } = from;
      if (corner.includes('w')) { const l = snap(clamp(from.x + dx, 0, from.x + from.w - LEAST)); w = from.x + from.w - l; x = l; }
      else w = snap(clamp(from.x + from.w + dx, from.x + LEAST, 1)) - from.x;
      if (corner.includes('n')) { const t = snap(clamp(from.y + dy, 0, from.y + from.h - LEAST)); h = from.y + from.h - t; y = t; }
      else h = snap(clamp(from.y + from.h + dy, from.y + LEAST, 1)) - from.y;
      onBox({ x, y, w, h });
    };
    const onUp = () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
  };

  return <>
    {gif.behind?.kind === 'image' && <img src={gif.behind.src} alt="" draggable={false}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
    {gif.behind?.kind === 'gif' && <GifSlot gif={gif.behind.gif} />}
    <div className={'gif-box' + (editing ? ' editing' : '')} onMouseDown={editing ? e => drag(e) : undefined}
      style={{ position: 'absolute', left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h) }}>
      <GifSlot gif={gif} />
      {editing && (['nw', 'ne', 'sw', 'se'] as Corner[]).map(c =>
        <span key={c} className={`gif-handle ${c}`} data-export="skip" onMouseDown={e => drag(e, c)} />)}
    </div>
  </>;
}
