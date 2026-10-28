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
import { moveOf, type Api, type Edits } from './store';
import { ALIGN_MARGIN, alignGroup, alignShifts, type Align } from './align';
import { canvasZoom } from './Editable';
import { analysisFor } from '../model/analysePhoto';
import { solveFrame, isCentred, type Rect, type Frame } from '../model/autoFrame';

const CLEARANCE = 0.02; // of the photo box width, around the copy block

/** Wraps a lockup's copy block. Zero-size and at the frame's origin, so
 *  children keep the exact absolute positions they had, and clicks still
 *  land on them rather than on a box spread over the photo. */
export function CopyBlock({ id, fixed, edits, children }: {
  id: string; fixed?: boolean; edits: Edits; children: ReactNode;
}) {
  const { dx, dy } = moveOf(edits, id);
  return <div data-copy={fixed ? 'fixed' : ''} data-copy-id={id}
    style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0,
             transform: dx || dy ? `translate(${dx}px, ${dy}px)` : undefined }}>{children}</div>;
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
  type Option = { side: Align | null; avoid: Rect[]; apply: () => void };
  let options: Option[];

  if (carded) {
    // Screen px per one px of the copy wrapper's own move, so a shift
    // measured on screen becomes the dx the wrapper is translated by.
    const parent = copy.parentElement!;
    const per = parent.getBoundingClientRect().width / (parent.clientWidth || 1);
    const moved = moveOf(api.edits, copyId);
    const home = { left: now.left - moved.dx * per, right: now.right - moved.dx * per };
    const fixed = copy.dataset.copy === 'fixed' || isCentred(home.left, home.right, sheet.left, sheet.width);
    const margin = sheet.width * ALIGN_MARGIN, width = home.right - home.left;
    const at = { left: sheet.left + margin, center: sheet.left + (sheet.width - width) / 2,
                 right: sheet.right - margin - width };
    const option = (side: Align | null, shift: number): Option => ({ side,
      avoid: [toBox(home.left + shift, now.top, width, now.bottom - now.top)],
      apply: () => api.nudge(copyId, shift / per, moved.dy) });
    options = [option(null, 0), ...fixed ? [] : (['left', 'center', 'right'] as const)
      .map(side => option(side, at[side] - home.left))];
  } else {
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
