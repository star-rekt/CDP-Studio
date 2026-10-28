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
import { ALIGN_MARGIN } from './align';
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

/** The copy block's id for the sheet a photo sits on, so resetting an
 *  auto-placed photo also puts its copy back. */
export const copyIdFor = (picId: string) =>
  copyOf(document.querySelector(`[data-id="${CSS.escape(picId)}"]`) ?? document.body)?.dataset.copyId;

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
    subject: analysis.subject, keep: analysis.keep };

  const copy = copyOf(box);
  const parts = copy ? [...copy.querySelectorAll('[data-id]')].map(e => e.getBoundingClientRect())
    .filter(r => r.width && r.height) : [];
  const sheet = box.closest('.sheet')?.getBoundingClientRect();
  if (!copy || !parts.length || !sheet) {
    const frame = solveFrame({ ...input, avoid: [] });
    api.setPic(id, { x: frame.x, y: frame.y, scale: frame.scale, auto: true, autoFor: srcKey(src), autoClean: frame.clean });
    return frame;
  }

  // Screen px per one px of the copy wrapper's own move, so a shift measured
  // on screen becomes the dx the wrapper is translated by.
  const parent = copy.parentElement!;
  const per = parent.getBoundingClientRect().width / (parent.clientWidth || 1);
  const copyId = copy.dataset.copyId!;
  const moved = moveOf(api.edits, copyId);
  const now = unionOf(parts);
  const home = { left: now.left - moved.dx * per, right: now.right - moved.dx * per };
  const fixed = copy.dataset.copy === 'fixed' || isCentred(home.left, home.right, sheet.left, sheet.width);
  const margin = sheet.width * ALIGN_MARGIN, width = home.right - home.left;
  const sides = { left: sheet.left + margin, centre: sheet.left + (sheet.width - width) / 2,
                  right: sheet.right - margin - width };
  // Shifts from the template's own position, in screen px; 0 = as designed.
  const options = fixed ? [{ side: null, shift: 0 }] : [{ side: null, shift: 0 },
    ...(['left', 'centre', 'right'] as const).map(side => ({ side, shift: sides[side] - home.left }))];

  const pad = box.clientWidth * CLEARANCE;
  const ranked = options.map(o => {
    const avoid: Rect = { x: (home.left + o.shift - b.left) * k - pad, y: (now.top - b.top) * k - pad,
      w: width * k + 2 * pad, h: (now.bottom - now.top) * k + 2 * pad };
    return { ...o, frame: solveFrame({ ...input, avoid: [avoid] }) };
  }).sort((p, q) => Number(q.frame.clean) - Number(p.frame.clean)
    || Math.round(p.frame.scale * 20) - Math.round(q.frame.scale * 20)
    || Number(q.shift === 0) - Number(p.shift === 0)
    || Number(q.side === analysis.side) - Number(p.side === analysis.side)
    || p.frame.cost - q.frame.cost);
  const best = ranked[0];
  api.nudge(copyId, best.shift / per, moved.dy);
  api.setPic(id, { x: best.frame.x, y: best.frame.y, scale: best.frame.scale,
    auto: true, autoFor: srcKey(src), autoClean: best.frame.clean });
  return best.frame;
}
