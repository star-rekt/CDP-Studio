/** Smart placement: put a lockup's copy block on the side of the photo with
 *  room for it, then zoom and pan the photo so its subject stays clear of it.
 *
 *  The copy block is whatever a lockup wraps in <CopyBlock> -- ticket, offer,
 *  code, divider, CTA; never the marquee or the brand strip. It moves as ONE
 *  translate on that wrapper, so every gap inside it is kept exactly. A
 *  lockup designed centred (`fixed`, or whose block sits within 5% of the
 *  canvas centre at its template position) never moves; only its photo is
 *  framed around it.
 *
 *  Every rect is read off the DOM, so rotation, nesting and each template's
 *  own frame scale need no per-template geometry. A rotated card is taken by
 *  its bounding box, which only ever errs towards more clearance. */
import type { ReactNode } from 'react';
import { moveOf, sizeOf, type Api, type Edits } from './store';
import { ALIGN_MARGIN, alignGroup, alignShifts, type Align } from './align';
import { canvasZoom } from './Editable';
import { analysisFor, GRID_W, GRID_H } from '../model/analysePhoto';
import { solveFrame, solveLayout, isCentred, type Rect, type Frame } from '../model/autoFrame';

const CLEARANCE = 0.02; // of the photo box width, around the copy block
const CARD_MARGIN = 0.03; // of the frame width: how close a card may come to the edge
const MIN_CARD = 0.75; // the smallest a card may shrink to

/** Wraps a lockup's copy block. Zero-size and at the frame's origin, so
 *  children keep the exact absolute positions they had, and clicks still
 *  land on them rather than on a box spread over the photo. Its move and
 *  size edits translate and scale the whole block as one, about that origin. */
export function CopyBlock({ id, fixed, edits, children }: {
  id: string; fixed?: boolean; edits: Edits; children: ReactNode;
}) {
  const { dx, dy } = moveOf(edits, id), s = sizeOf(edits, id);
  return <div data-copy={fixed ? 'fixed' : ''} data-copy-id={id}
    style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transformOrigin: '0 0',
             transform: dx || dy || s !== 1 ? `translate(${dx}px, ${dy}px) scale(${s})` : undefined }}>{children}</div>;
}

/** A short stand-in for a src in saved edits -- an upload's src is a
 *  multi-megabyte data URL, which has no business being stored twice. */
export const srcKey = (src: string) => src.length > 200 ? `${src.length}:${src.slice(-48)}` : src;

const copyOf = (box: Element) =>
  box.closest('.sheet')?.querySelector<HTMLElement>('[data-copy-id]') ?? null;

/** Every id smart placement may have moved for the sheet a photo sits on
 *  (the block wrapper and each run inside it), so resetting an auto-placed
 *  photo can put its copy back -- moves only, never the text itself. */
export const copyIdsFor = (picId: string) => {
  const copy = copyOf(document.querySelector(`[data-id="${CSS.escape(picId)}"]`) ?? document.body);
  return copy ? [copy.dataset.copyId!, ...[...copy.querySelectorAll<HTMLElement>('[data-id]')].map(e => e.dataset.id!)] : [];
};

const unionOf = (rects: DOMRect[]) => {
  const left = Math.min(...rects.map(r => r.left)), top = Math.min(...rects.map(r => r.top));
  return { left, top, right: Math.max(...rects.map(r => r.right)), bottom: Math.max(...rects.map(r => r.bottom)) };
};

export async function autoPlace({ id, box, natural, initialScale, src, api }: {
  id: string; box: HTMLElement; natural: { w: number; h: number };
  initialScale: number; src: string; api: Api;
}): Promise<Frame | null> {
  const analysis = await analysisFor(src);
  if (!analysis || !box.isConnected) return null;
  const b = box.getBoundingClientRect();
  const k = box.clientWidth / b.width; // screen px -> the photo box's own px
  const input = { natural, box: { w: box.clientWidth, h: box.clientHeight }, initialScale,
    subject: analysis.subject, parts: analysis.parts, keep: analysis.keep };

  const copy = copyOf(box);
  const parts = copy ? [...copy.querySelectorAll('[data-id]')].map(e => e.getBoundingClientRect())
    .filter(r => r.width && r.height) : [];
  const sheet = box.closest('.sheet')?.getBoundingClientRect();
  if (!copy || !parts.length || !sheet) {
    const frame = solveFrame({ ...input, avoid: [] });
    api.setPic(id, { x: frame.x, y: frame.y, scale: frame.scale, auto: true, autoFor: srcKey(src), autoClean: frame.clean });
    return frame;
  }

  const copyId = copy.dataset.copyId!;
  const pad = box.clientWidth * CLEARANCE;
  const toBox = (left: number, top: number, w: number, h: number): Rect =>
    ({ x: (left - b.left) * k - pad, y: (top - b.top) * k - pad, w: w * k + 2 * pad, h: h * k + 2 * pad });
  const now = unionOf(parts);
  // A ticket card (one part covering most of the block) carries its copy
  // with it: the whole block moves as one. Free-standing copy (a hero
  // lockup) is aligned line by line instead -- the align panel's own AUTO
  // mode, so lines left-, centre- or right-align to the margin rather than
  // a right-aligned stack being slid across the canvas.
  const blockArea = (now.right - now.left) * (now.bottom - now.top);
  const carded = parts.some(r => r.width * r.height >= blockArea * 0.6);
  if (carded && copy.dataset.copy !== 'fixed') {
    // Busy frames: the card (ticket + copy) shrinks as one, down to
    // MIN_CARD, and moves to the best free space -- clear of every person,
    // of the marquee, its band, the brand strip -- with the photo's crop
    // searched at the same time (solveLayout).
    const parent = copy.parentElement!;
    const pr = parent.getBoundingClientRect();
    const per = pr.width / (parent.clientWidth || 1); // screen px per wrapper px
    const moved = moveOf(api.edits, copyId), was = sizeOf(api.edits, copyId);
    // The card as designed, in wrapper px: undo the current translate+scale.
    const local = (sx: number, sy: number) => [(sx - pr.left) / per, (sy - pr.top) / per];
    const [nl, nt] = local(now.left, now.top), [nr, nb] = local(now.right, now.bottom);
    const home = { l: (nl - moved.dx) / was, t: (nt - moved.dy) / was, r: (nr - moved.dx) / was, b: (nb - moved.dy) / was };
    const inBox = (lx: number, ly: number) => ({ x: (pr.left + lx * per - b.left) * k, y: (pr.top + ly * per - b.top) * k });
    const h0 = inBox(home.l, home.t), h1 = inBox(home.r, home.b);
    const card = { w: h1.x - h0.x + 2 * pad, h: h1.y - h0.y + 2 * pad, cx: (h0.x + h1.x) / 2, cy: (h0.y + h1.y) / 2 };
    const sheetEl = box.closest('.sheet')!;
    const inset = sheet.width * CARD_MARGIN;
    const bounds = { x: (sheet.left + inset - b.left) * k, y: (sheet.top + inset - b.top) * k,
      w: (sheet.width - 2 * inset) * k, h: (sheet.height - 2 * inset) * k };
    const obstacles = [...sheetEl.querySelectorAll<HTMLElement>('[data-id], [data-keepout]')]
      .filter(e => e !== sheetEl && !copy.contains(e) && e !== box && !box.contains(e) && !e.contains(box))
      .map(e => e.getBoundingClientRect())
      .filter(r => r.width && r.height && r.width * r.height < sheet.width * sheet.height * 0.5)
      .map(r => toBox(r.left, r.top, r.width, r.height));
    const layout = solveLayout({ ...input, grid: analysis.grid, gridW: GRID_W, gridH: GRID_H,
      card, bounds, obstacles, minScale: MIN_CARD });
    // translate(t) scale(s) about the wrapper's origin: the designed centre
    // hc lands on the target when t = target - s * hc.
    const s = layout.card.s;
    const target = local(layout.card.cx / k + b.left, layout.card.cy / k + b.top);
    const hc = [(home.l + home.r) / 2, (home.t + home.b) / 2];
    api.resize(copyId, s);
    api.nudge(copyId, target[0] - s * hc[0], target[1] - s * hc[1]);
    api.setPic(id, { x: layout.frame.x, y: layout.frame.y, scale: layout.frame.scale,
      auto: true, autoFor: srcKey(src), autoClean: layout.clean });
    return layout.frame;
  }

  type Option = { side: Align | null; avoid: Rect[]; apply: () => void };
  let options: Option[];
  {
    const ids = [...copy.querySelectorAll<HTMLElement>('[data-id]')].map(e => e.dataset.id!);
    const zoom = canvasZoom(box);
    const fixed = copy.dataset.copy === 'fixed' || isCentred(now.left, now.right, sheet.left, sheet.width);
    const option = (side: Align | null): Option => {
      const plan = side ? alignShifts(ids, side) : alignShifts(ids, 'left').map(p => ({ ...p, shift: 0 }));
      return { side, avoid: plan.map(({ box: e, shift }) => toBox(sheet.left + (e.left + shift) * zoom,
          sheet.top + e.top * zoom, (e.right - e.left) * zoom, (e.bottom - e.top) * zoom)),
        apply: () => { if (side) alignGroup(ids, side, api.edits, api.nudge); } };
    };
    options = [option(null), ...fixed ? [] : (['left', 'center', 'right'] as const).map(option)];
  }

  const preferred: Align = analysis.side === 'centre' ? 'center' : analysis.side;
  const ranked = options.map(o => ({ ...o, frame: solveFrame({ ...input, avoid: o.avoid }) }))
    .sort((p, q) => Number(q.frame.clean) - Number(p.frame.clean)
      || Math.round(p.frame.scale * 20) - Math.round(q.frame.scale * 20)
      || Number(q.side === null) - Number(p.side === null)
      || Number(q.side === preferred) - Number(p.side === preferred)
      || p.frame.cost - q.frame.cost);
  const best = ranked[0];
  best.apply();
  api.setPic(id, { x: best.frame.x, y: best.frame.y, scale: best.frame.scale,
    auto: true, autoFor: srcKey(src), autoClean: best.frame.clean });
  return best.frame;
}
