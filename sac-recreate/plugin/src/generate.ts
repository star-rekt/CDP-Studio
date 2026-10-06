/** Building an asset from a brief, on a reference board's measured geometry.
 *
 *  Nothing here invents a layout. The frame size, where the photography sits,
 *  where the copy block sits, how it is aligned and how tall the offer is are
 *  all read off an asset that shipped; the brief supplies the words and the
 *  gallery supplies the pictures. That is the whole idea -- a generated frame
 *  is a registered layout filled with new content, not a composition sampled
 *  from a space of options, which is what produced boards nobody could explain.
 *
 *  It emits a NodeSpec, so rebuild.ts draws it. There is one drawing path in
 *  this plugin and this is not a second one.
 */
import type { NodeSpec, PaintSpec, SegmentSpec } from './spec';
import type { Brief, Board } from './brief';
import { SWAP, ZONE_LIST, pursuitOf } from './relocate';

const INK = '#1A1A1A';
const CREAM = '#F5EBDF';

type Font = { family: string; style: string };
type Asset = Board['assets'][number];

const hexPaint = (hex: string): PaintSpec =>
  ({ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: hex } as unknown as PaintSpec);

const imagePaint = (key: string): PaintSpec =>
  ({ type: 'IMAGE', visible: true, opacity: 1, blendMode: 'NORMAL',
     scaleMode: 'FILL', imageHash: SWAP + key, scalingFactor: 1,
     imageTransform: [[1, 0, 0], [0, 1, 0]] } as unknown as PaintSpec);

/** Cap height as a share of font size, for the families in use here. Type is
 *  positioned by its cap height on these boards, not its line box. */
const CAP = 0.72;

/** The ramp, relative to the offer. The reference boards record one cap height
 *  per asset -- the offer's -- because ranking a frame's type by size is what
 *  identifies the roles in the first place: the offer is rank 1 on every format
 *  of both boards measured. The rest follow that order. This is the one
 *  proportion in the file not read from the reference, and it is reported. */
const RAMP: Record<string, number> = {
  urgency: 0.33, name: 0.55, offer: 1, code: 0.33, cta: 0.30,
};

let seq = 0;
const node = (n: Partial<NodeSpec> & { name: string; type: string }): NodeSpec => ({
  id: `gen-${++seq}`, visible: true, opacity: 1, blendMode: 'PASS_THROUGH', rotation: 0,
  x: 0, y: 0, w: 0, h: 0, iw: 0, ih: 0, ...n,
} as NodeSpec);

/** Pick the asset of this format that best fits the brief's phase. */
function assetFor(board: Board, format: string, phases: string[]): Asset | null {
  const all = board.assets.filter(a => a.format === format && a.size?.length === 2);
  if (!all.length) return null;
  const withCopy = all.filter(a => a.copy?.rect);
  const pool = withCopy.length ? withCopy : all;
  return pool.find(a => (a.phases ?? []).some(p => phases.includes(p))) ?? pool[0];
}

export type Generated = {
  spec: NodeSpec; notes: string[];
  /** The copy block, in frame pixels, for the fitting pass on the canvas. */
  copy?: { box: { x: number; y: number; w: number; h: number }; align: string };
};

export function generate(
  brief: Brief, board: Board, format: string, font: Font,
  pursuit = '', seed = '',
): Generated | null {
  const asset = assetFor(board, format, brief.phases);
  if (!asset) return null;
  const notes: string[] = [];
  const [W, H] = asset.size;

  const photos = ZONE_LIST.filter(z => !pursuit || pursuitOf(z.id) === pursuit);
  if (!photos.length) { notes.push(`no ${pursuit} photographs; used the whole pool`); }
  const pool = photos.length ? photos : ZONE_LIST;
  const pick = (n: number) => pool[(Math.abs(hash(seed + format + n))) % pool.length];

  // --- the ground -------------------------------------------------------
  const ground = asset.ground;
  const frameFills: PaintSpec[] = ground?.role === 'photo-bleed'
    ? [imagePaint(pick(0).key)]
    : [hexPaint(ground?.fill || CREAM)];
  if (!ground) notes.push('this asset recorded no ground; used cream');

  // --- imagery and plates, exactly where the reference put them ----------
  const children: NodeSpec[] = [];
  let tiles = 0;
  const elements = dedupe(asset.elements ?? [], notes);
  elements.forEach((e, i) => {
    if (!e.rect || e.rect.length !== 4) return;
    if (e.role === 'texture') return;            // the paper ground, already the fill
    const [x, y, w, h] = e.rect;
    const fill =
      e.role === 'photo-tile' || e.role === 'photo-bleed' ? imagePaint(pick(i + 1).key)
      : e.role === 'accent-field' ? hexPaint(asset.accent?.hue || INK)
      : hexPaint(asset.copy?.tone === 'cream' ? INK : CREAM);   // a plate
    if (e.role === 'photo-tile' || e.role === 'photo-bleed') tiles++;
    const rw = Math.max(1, w * W), rh = Math.max(1, h * H);
    children.push(node({
      name: e.role, type: 'RECTANGLE',
      x: x * W, y: y * H, w: rw, h: rh, iw: rw, ih: rh,
      fills: [fill], cornerRadius: e.radius ?? 0,
    }));
  });

  // --- the copy ---------------------------------------------------------
  const c = asset.copy;
  if (!c?.rect) {
    if (!children.length) return null;        // no copy and no imagery is not an asset
    notes.push('this asset recorded no copy block, so the frame carries imagery only');
    return { spec: frame(), notes };
  }
  const [cx, cy, cw, ch] = c.rect;
  const boxW = Math.max(1, cw * W), boxH = Math.max(1, ch * H);
  // The recorded cap height is the offer's, as a share of the FRAME -- but some
  // assets recorded it against a sub-element, which gave a 6px offer on a
  // 704x164 tile and 12px on a 1200x1604 email. So it is kept where it lands
  // somewhere sane inside the block it has to live in, and pulled into range
  // where it does not. The fitting pass shrinks anything still too big.
  const lo = boxH * 0.18, hi = boxH * 0.55;
  const recorded = (c.capHeight ?? 0) * H;
  const cap = clamp(recorded || lo, lo, hi);
  if (!c.capHeight) notes.push('no cap height recorded; sized from the copy block');
  else if (Math.abs(cap - recorded) > 1) notes.push(
    `recorded cap height is ${Math.round(recorded)}px, outside the ${Math.round(lo)}-${Math.round(hi)}px `
    + 'the copy block can carry, so it was brought into range');

  const align = c.align === 'centre' ? 'CENTER' : c.align === 'right' ? 'RIGHT' : 'LEFT';
  const ink = c.tone === 'cream' ? CREAM : INK;
  const accent = asset.accent?.hue || ink;

  // Copy over photography needs something behind it. The reference boards do
  // this with a plate and the dissection records one where it exists; where it
  // does not and the copy still lands on a picture, one is added rather than
  // leaving white type on a bright sky. It is reported, because unlike
  // everything else on the frame it is not read off the reference.
  const overPhoto = ground?.role === 'photo-bleed'
    || elements.some(e => (e.role === 'photo-tile' || e.role === 'photo-bleed')
      && overlapOfSmaller(e.rect, c.rect) > 0.25);
  const hasPlate = elements.some(e => e.role === 'plate' && overlapOfSmaller(e.rect, c.rect) > 0.5);
  if (overPhoto && !hasPlate) {
    const pad = Math.min(W, H) * 0.03;
    const px = Math.max(0, cx * W - pad), py = Math.max(0, cy * H - pad);
    const pw = Math.min(W - px, boxW + pad * 2), ph = Math.min(H - py, boxH + pad * 2);
    children.push(node({
      name: 'copy plate', type: 'RECTANGLE',
      x: px, y: py, w: pw, h: ph, iw: pw, ih: ph,
      opacity: 0.55, cornerRadius: 0,
      fills: [hexPaint(c.tone === 'cream' ? INK : CREAM)],
    }));
    notes.push('the copy lands on photography and the reference recorded no plate, '
      + 'so one was added behind it — the only thing on this frame not read off the reference');
  }

  const lines = ([
    ['urgency', brief.duration, accent],
    ['name', brief.name, ink],
    ['offer', brief.offer, ink],
    ['code', brief.code ? `CODE ${brief.code}` : '', ink],
    ['cta', 'SHOP NOW', ink],
  ] as [string, string, string][]).filter(([, t]) => t);

  // Lay the stack out at the reference's cap height, then shrink to fit the
  // block it recorded. Overflowing the measured box would put type where the
  // design never had any, which is the failure this whole approach avoids.
  const gap = 0.38;
  const unit = lines.reduce((s, [role]) => s + RAMP[role] * (1 + gap), 0) - RAMP[lines[lines.length - 1][0]] * gap;
  let scale = 1;
  if (unit * cap > boxH) { scale = boxH / (unit * cap); notes.push(
    `the stack is taller than the recorded copy block, so type was scaled to ${Math.round(scale * 100)}%`); }

  let y = cy * H;
  for (const [role, text, colour] of lines) {
    const size = (cap * RAMP[role] * scale) / CAP;
    const lineH = cap * RAMP[role] * scale;
    children.push(node({
      name: role, type: 'TEXT',
      x: cx * W, y, w: boxW, h: lineH, iw: boxW, ih: lineH,
      characters: text,
      textAlignHorizontal: align, textAlignVertical: 'TOP', textAutoResize: 'HEIGHT',
      leadingTrim: 'CAP_HEIGHT',
      fills: [hexPaint(colour)],
      segments: [{
        start: 0, end: text.length, characters: text,
        fontName: font, fontSize: size, textCase: 'UPPER', textDecoration: 'NONE',
        lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 },
        fills: [hexPaint(colour)],
      } as SegmentSpec],
    }));
    y += lineH * (1 + gap);
  }

  notes.push(`${tiles} photograph(s), ${lines.length} line(s) of copy, `
    + `offer cap height ${Math.round(cap)}px`);
  return { spec: frame(), notes,
           copy: { box: { x: cx * W, y: cy * H, w: boxW, h: boxH }, align } };

  function frame(): NodeSpec {
    return node({
      name: `${brief.type} · ${format} · from ${board.campaign}`,
      type: 'FRAME', x: 0, y: 0, w: W, h: H, iw: W, ih: H,
      clipsContent: true, fills: frameFills, children,
    });
  }
}

/** Drop elements that are the same region recorded more than once.
 *
 *  A board carries its phases as separate artboards -- Launch, Ends Today --
 *  and the dissection recorded each one's photography against the same asset.
 *  SC26_0055's hero came back with three photo panels at [0.014,0,0.533,1],
 *  [0,0,0.525,1] and [0,0,0.503,1]: one left-half panel, written down three
 *  times. Drawn literally that is three photographs stacked on each other.
 *  Two rects that cover mostly the same area are treated as one. */
function dedupe(els: NonNullable<Asset['elements']>, notes: string[]) {
  const kept: typeof els = [];
  let dropped = 0;
  for (const e of els) {
    if (!e.rect || e.rect.length !== 4) continue;
    if (kept.some(k => k.role === e.role && overlapOfSmaller(k.rect, e.rect) > 0.5)) { dropped++; continue; }
    kept.push(e);
  }
  if (dropped) notes.push(`${dropped} element(s) were the same region recorded for another phase, so drawn once`);
  return kept;
}

/** How much of the smaller of two [x,y,w,h] rects the overlap covers.
 *
 *  Measured against the smaller one rather than the union, because a duplicate
 *  is often recorded at a slightly different size and one nearly inside the
 *  other scores low on union. A real collage's tiles abut rather than overlap:
 *  SC26_0060's hero lays four at [0.038,0.473,...], [0.359,0.311,...],
 *  [0.668,0.311,...] and [0.668,0.676,...], which touch nowhere. */
function overlapOfSmaller(a: number[], b: number[]): number {
  const x = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]));
  const y = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
  const small = Math.min(a[2] * a[3], b[2] * b[3]);
  return small > 0 ? (x * y) / small : 0;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h | 0;
}
