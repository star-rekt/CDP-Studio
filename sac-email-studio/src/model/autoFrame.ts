/** Framing for smart placement: the zoom and pan that keep a photo's subject
 *  clear of the copy block, as pure maths over the cached analysis
 *  (analysePhoto.ts) -- no DOM, no model, a few ms per placement.
 *
 *  `project` is Picture.tsx's crop maths exactly (cover, then initialScale x
 *  the designer's zoom, then a pan across the real pixel overflow), so a
 *  frame solved here is the crop the asset will actually show.
 *
 *  `solveFrame` grid-searches zoom 1-2x and pan 0-100 in both axes. A frame
 *  is clean when every person or object (`parts`) is whole in view -- or as
 *  much of them as can fit, heads first when they're taller than the box --
 *  no face or head (`keep`) is cut off, and none of it touches `avoid`. Among clean frames the least
 *  zoom wins, then the subject nearest the third away from the copy. When no
 *  frame is clean the least-bad one comes back with `clean: false`, so the
 *  panel can say it needs a hand. */
import type { Box } from './analysePhoto';

/** Off-switch for the whole feature: false and nothing is ever auto-placed. */
export const SMART_PLACEMENT = true;

export type Rect = { x: number; y: number; w: number; h: number };
export type FrameInput = { natural: { w: number; h: number }; box: { w: number; h: number };
  initialScale: number; subject: Box; keep: Box[]; avoid: Rect[];
  /** Each person/object separately; defaults to the one subject box. */
  parts?: Box[] };
export type Frame = { x: number; y: number; scale: number; clean: boolean; cost: number };

export const intersect = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x))
  * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

const geometry = ({ natural, box, initialScale }: FrameInput, scale: number) => {
  const s = Math.max(box.w / natural.w, box.h / natural.h) * initialScale * scale;
  const rw = natural.w * s, rh = natural.h * s;
  return { rw, rh, ox: Math.max(0, rw - box.w), oy: Math.max(0, rh - box.h) };
};

export function project(input: FrameInput, scale: number, x: number, y: number, [u, v, w, h]: Box): Rect {
  const { rw, rh, ox, oy } = geometry(input, scale);
  const left = input.box.w / 2 - rw / 2 + (50 - x) / 100 * ox;
  const top = input.box.h / 2 - rh / 2 + (50 - y) / 100 * oy;
  return { x: left + u * rw, y: top + v * rh, w: w * rw, h: h * rh };
}

/** Whether a copy block sits on the canvas centre line (within 5% of its
 *  width) -- a centred lockup keeps its copy where the design put it. */
export const isCentred = (left: number, right: number, canvasLeft: number, canvasWidth: number) =>
  Math.abs((left + right) / 2 - (canvasLeft + canvasWidth / 2)) < canvasWidth * 0.05;

const STEPS = Array.from({ length: 51 }, (_, i) => i * 2);

export function solveFrame(input: FrameInput): Frame {
  const { box, avoid } = input;
  const frameRect = { x: 0, y: 0, w: box.w, h: box.h };
  const copyX = avoid.length
    ? avoid.reduce((sum, r) => sum + (r.x + r.w / 2) * r.w * r.h, 0) / avoid.reduce((sum, r) => sum + r.w * r.h, 0)
    : box.w / 2;
  const targetX = !avoid.length ? box.w / 2 : copyX < box.w / 2 ? box.w * 2 / 3 : box.w / 3;
  let best: Frame = { x: 50, y: 50, scale: 1, clean: false, cost: Infinity };
  for (let i = 0; i <= 20; i++) {
    const scale = 1 + i * 0.05;
    const { ox, oy } = geometry(input, scale);
    for (const x of ox ? STEPS : [50])
      for (const y of oy ? STEPS : [50]) {
        const keep = input.keep.map(k => project(input, scale, x, y, k));
        if (keep.some(k => k.x < 0 || k.y < 0 || k.x + k.w > box.w || k.y + k.h > box.h)) continue;
        const s = project(input, scale, x, y, input.subject);
        const parts = (input.parts?.length ? input.parts : [input.subject]).map(b => project(input, scale, x, y, b));
        const area = Math.max(parts.reduce((sum, r) => sum + r.w * r.h, 0), 1e-6);
        // Each person measured against the most of them that CAN be in view:
        // someone in a portrait photo cover-fitted to a landscape box is
        // taller than the box at any zoom, so "fully visible" could never pass.
        const visible = Math.min(...parts.map(r =>
          intersect(r, frameRect) / Math.max(Math.min(r.w, box.w) * Math.min(r.h, box.h), 1e-6)));
        const overlap = avoid.reduce((sum, a) => sum
          + parts.reduce((t, r) => t + intersect(a, r), 0)
          + keep.reduce((t, r) => t + intersect(a, r), 0), 0) / area;
        const clean = overlap === 0 && visible >= 0.95;
        // A subject taller than the box keeps its top (heads) in view.
        const vertical = s.h > box.h ? Math.abs(s.y) / box.h : Math.abs(s.y + s.h / 2 - box.h / 2) / box.h;
        const thirds = Math.abs(s.x + s.w / 2 - targetX) / box.w + 0.5 * vertical;
        const cost = clean ? (scale - 1) * 10 + thirds
          // Not clean: losing the subject out of frame is worse than some
          // overlap with the copy, and zooming in to dodge it rarely helps.
          : 1000 + overlap * 100 + (1 - visible) * 400 + (scale - 1) * 5;
        if (cost < best.cost) best = { x, y, scale, clean, cost };
      }
  }
  return best;
}
