import type { NodeSpec, PaintSpec, Matrix } from './spec';
import ZONES from './copy-zones.json';

/** Moving the copy, by changing the photograph under it.
 *
 *  Text placement on its own does not work and the attempt is recorded in
 *  variations.ts: a copy block moved across a photograph lands on whatever that
 *  photograph has there, and panning the crop cannot help because the quiet
 *  space may simply not exist in that picture.
 *
 *  So this does not move copy across an image. It swaps in a DIFFERENT
 *  photograph -- one reviewed as able to carry type, with a published copy zone
 *  saying where -- and puts the copy in that zone. The image change and the
 *  text move arrive together because one causes the other.
 */

export type Zone = { id: string; key: string; rect: [number, number, number, number];
                     band: string; surface: string; note: string };
export const ZONE_LIST = (ZONES as unknown as { zones: Zone[] }).zones;

/** A paint the rebuild must resolve: the image is named by its published
 *  component key, because a plugin cannot turn a key into an image hash without
 *  an await and the variation layer is pure. */
export const SWAP = 'SWAP:';

/** The window a frame of this shape takes out of a source image, centred a
 *  little above middle as the renderer's own crop does. */
export function cropFor(imgW: number, imgH: number, frameW: number, frameH: number):
  { x: number; y: number; w: number; h: number } {
  const want = frameW / frameH, have = imgW / imgH;
  const w = want > have ? 1 : want / have;
  const h = want > have ? have / want : 1;
  const c = (v: number, m: number) => Math.max(0, Math.min(m, v));
  return { x: c(0.5 - w / 2, 1 - w), y: c(0.45 - h / 2, 1 - h), w, h };
}

/** Where a zone on the SOURCE image lands inside the cropped frame.
 *
 *  The crop shows a window of the picture, so a band at the top of the source
 *  is only at the top of the frame if the window starts at the top. Returns
 *  null when the crop cuts the band out -- which is the common case for a 9:16
 *  story, and the reason a zone is not a property of an image alone. */
export function zoneInFrame(zone: Zone, crop: { x: number; y: number; w: number; h: number }):
  { x: number; y: number; w: number; h: number } | null {
  const [zx, zy, zw, zh] = zone.rect;
  const x0 = Math.max(zx, crop.x), y0 = Math.max(zy, crop.y);
  const x1 = Math.min(zx + zw, crop.x + crop.w), y1 = Math.min(zy + zh, crop.y + crop.h);
  if (x1 - x0 <= 0 || y1 - y0 <= 0) return null;
  return { x: (x0 - crop.x) / crop.w, y: (y0 - crop.y) / crop.h,
           w: (x1 - x0) / crop.w, h: (y1 - y0) / crop.h };
}

/** Is this frame a single photograph filling it? Only then is swapping the
 *  picture a change to the composition rather than a change to one tile. */
export function bleedPaint(spec: NodeSpec): PaintSpec | null {
  for (const f of spec.fills ?? [])
    if (f.type === 'IMAGE' && f.visible) return f;
  return null;
}

export type Relocation = {
  zone: Zone;
  /** Where the copy goes, as fractions of the frame. */
  target: { x: number; y: number; w: number; h: number };
  /** The crop to apply to the new photograph. */
  transform: Matrix;
  /** How far the copy travels, as a fraction of the frame. */
  distance: number;
};

/** Pick a photograph whose zone can hold this copy block, and say where.
 *
 *  Candidates are rejected when the crop cuts their band out, or when what
 *  survives is smaller than the copy that has to sit in it. Among those left,
 *  the one that moves the copy FURTHEST wins: a variation that shifts the
 *  lockup by a few per cent is not a variation, and the whole point of this one
 *  is that the type ends up somewhere else.
 */
export function relocate(
  frameW: number, frameH: number,
  copy: { x: number; y: number; w: number; h: number },
  imageSize: (id: string) => { width: number; height: number } | null,
  /** Something stable about this frame -- its name. Used only to choose among
   *  candidates that are all good enough, so two frames in one run do not both
   *  get the same photograph. Ranking by distance alone picked the same teal
   *  wall for every format, because the largest zone always moves furthest. */
  seed = '',
  exclude: string[] = [],
): { best: Relocation | null; considered: number; rejected: Record<string, number> } {
  const rejected: Record<string, number> = { cropped: 0, tooSmall: 0, noSize: 0, excluded: 0 };
  let best: Relocation | null = null, considered = 0;
  const viable: Relocation[] = [];

  for (const zone of ZONE_LIST) {
    if (exclude.includes(zone.id)) { rejected.excluded++; continue; }
    const size = imageSize(zone.id);
    if (!size) { rejected.noSize++; continue; }
    const crop = cropFor(size.width, size.height, frameW, frameH);
    const inFrame = zoneInFrame(zone, crop);
    if (!inFrame) { rejected.cropped++; continue; }
    // The copy must fit, with a little room so type does not touch the edge of
    // the quiet area.
    const margin = 0.02;
    if (inFrame.w < copy.w + margin * 2 || inFrame.h < copy.h + margin * 2) { rejected.tooSmall++; continue; }
    considered++;
    // Seat the block at the zone's leading corner, inset by the margin.
    const target = { x: inFrame.x + margin, y: inFrame.y + margin, w: copy.w, h: copy.h };
    const distance = Math.hypot(target.x - copy.x, target.y - copy.y);
    const transform: Matrix = [[crop.w, 0, crop.x], [0, crop.h, crop.y]];
    viable.push({ zone, target, transform, distance });
  }

  // Everything that moves the copy a real distance is a good answer; which of
  // them is chosen is arbitrary, so it is made stable rather than always the
  // same. Sorted furthest first, then one is taken by the frame's own name.
  const far = viable.filter(v => v.distance >= 0.15).sort((a, b) => b.distance - a.distance);
  const pool = far.length ? far.slice(0, 6) : viable.sort((a, b) => b.distance - a.distance).slice(0, 1);
  if (pool.length) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    best = pool[(h >>> 0) % pool.length];
  }
  return { best, considered, rejected };
}
