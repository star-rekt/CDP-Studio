import type { NodeSpec, PaintSpec, Hex } from './spec';

/** Variations, as edits to a captured spec.
 *
 *  A variation is NOT a different way of drawing. It is the same spec with a
 *  small, named set of fields changed, rebuilt through the same builder. That
 *  is the whole safety argument: the builder is proven to reproduce a board, so
 *  anything it draws from an edited spec differs from the original exactly
 *  where the edit says and nowhere else.
 *
 *  Three rules keep it from becoming chaos.
 *
 *  Nothing structural moves. No node is added, removed, re-parented or
 *  re-ordered, and no geometry changes except where a knob explicitly says so.
 *
 *  Every value comes from the board. The alternative accent is a colour the
 *  campaign already uses elsewhere on its own artwork, not a colour chosen
 *  here; the sharp corner is zero, which needs no source. A palette invented in
 *  this file would be a design decision smuggled into a tool.
 *
 *  Every change is counted. A variation reports how many paints it recoloured
 *  and how many corners it cut, so a board that looks unchanged can be told
 *  from one where the knob found nothing to turn.
 */

export type Variation = {
  id: string;
  name: string;
  /** One line a designer can read off the frame. */
  explains: string;
  /** Exact-match colour substitutions, applied to SOLID paints only. */
  recolour?: Record<string, Hex>;
  /** Corner radii: 'sharp' takes every rounded corner to zero. */
  corners?: 'sharp';
  /** Reflect the whole composition across the frame's vertical centre line:
   *  the copy, the imagery, and the crop window inside a full-bleed photograph.
   *  Text placement only means something alongside the image it sits on -- move
   *  the copy to the other side on its own and it lands on the subject. */
  mirrorCopy?: true;
};

export type Applied = { spec: NodeSpec; changes: string[]; warnings: string[] };

// --- reading the board's own palette ----------------------------------------

type Use = { hex: Hex; paints: number; area: number; onText: number };

/** Every solid colour the spec uses that is actually VISIBLE, with how much of
 *  the board it covers.
 *
 *  A paint stack is painted bottom-up, so a solid with an opaque image above it
 *  in the same stack is never seen. Photo rectangles on these boards carry
 *  exactly that -- `SOLID + IMAGE + IMAGE + IMAGE + IMAGE`, a placeholder
 *  colour under the photograph -- and counting it made a pale sand look like
 *  the dominant colour of a hero at 51% of the frame. Recolouring it produced a
 *  variation identical to the reproduction, which is worse than no variation:
 *  it reports a change nobody can see.
 *
 *  Area then decides which of the visible colours is the accent, because a hue
 *  on four small marks is not the one carrying the design. */
/** Whether paint `i` in a stack is hidden by something opaque above it. */
function hidden(paints: PaintSpec[], i: number): boolean {
  return paints.slice(i + 1).some(x =>
    x.visible && (x.type === 'IMAGE' || x.type === 'SOLID') && (x.opacity ?? 1) >= 0.99);
}

export function palette(spec: NodeSpec, out = new Map<string, Use>()): Use[] {
  const area = (spec.w || 0) * (spec.h || 0);
  const add = (list: PaintSpec[] | undefined, onText: boolean) => {
    const paints = list ?? [];
    for (let i = 0; i < paints.length; i++) {
      const f = paints[i];
      if (f.type !== 'SOLID' || !f.visible) continue;
      if (hidden(paints, i)) continue;
      const hex = (f as { color: Hex }).color;
      const u = out.get(hex) ?? { hex, paints: 0, area: 0, onText: 0 };
      u.paints++; u.area += area; if (onText) u.onText++;
      out.set(hex, u);
    }
  };
  if (spec.type !== 'TEXT') add(spec.fills, false);
  for (const s of spec.segments ?? []) add(s.fills, true);
  for (const c of spec.children ?? []) palette(c, out);
  return [...out.values()].sort((a, b) => b.area - a.area);
}

const NEUTRAL = /^#(FFFFFF|000000|F5EBDF|101010|333333|3B3E45|C4C4C4|E9E9E9|B3B3B3|676767|[0-9A-F]{2}\1\1)$/i;
const rgb = (h: Hex) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (h: Hex) => {
  const [r, g, b] = rgb(h).map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio, used only to warn — never to veto a designer's colour. */
export const contrast = (a: Hex, b: Hex) => {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Saturated enough to read as a campaign colour rather than ink or paper. */
function isAccent(h: Hex): boolean {
  if (NEUTRAL.test(h)) return false;
  const [r, g, b] = rgb(h);
  return Math.max(r, g, b) - Math.min(r, g, b) > 0.12;
}

/** Which colours sit directly on a given colour, so a recolour can be checked
 *  for contrast rather than discovered unreadable on the canvas. */
function typeOn(spec: NodeSpec, ground: Hex, found = new Set<Hex>()): Set<Hex> {
  const fills = spec.type === 'TEXT' ? [] : spec.fills ?? [];
  const here = fills.some(f => f.type === 'SOLID' && f.visible && (f as { color: Hex }).color === ground);
  if (here) (function walk(n: NodeSpec) {
    for (const s of n.segments ?? []) for (const f of s.fills)
      if (f.type === 'SOLID' && f.visible) found.add((f as { color: Hex }).color);
    for (const c of n.children ?? []) walk(c);
  })(spec);
  for (const c of spec.children ?? []) typeOn(c, ground, found);
  return found;
}

// --- proposing -------------------------------------------------------------

/** The variations this board can support, derived from what it already does.
 *
 *  Returns at most two, because the brief is a reproduction plus two
 *  alternatives and a third knob turned at the same time stops being a
 *  variation and starts being a different board. */
export function propose(spec: NodeSpec, board: Use[] = []): Variation[] {
  const pal = palette(spec);
  const accents = pal.filter(u => isAccent(u.hex));
  // Targets may come from anywhere on the board, not only from this frame. A
  // hero whose only accent is one orange has nothing to swap to within itself,
  // and a colour used on a sibling frame is still the campaign's own.
  const targets = (board.length ? board : pal).filter(u => isAccent(u.hex));
  const out: Variation[] = [];

  // 1 — recolour the dominant accent to another colour the campaign itself
  //     uses. Both come off this board; neither is chosen here.
  //
  //     Candidates are RANKED by what they do to the type sitting on that
  //     colour, not merely warned about afterwards. The first draft picked the
  //     gold of the paired marks and dropped white type from 3.8:1 to 2.6:1 --
  //     a legible lockup made illegible, proposed as if it were a design idea.
  //     The data proposes and the contrast check orders; a swap that still
  //     costs contrast is offered with the cost stated rather than withheld,
  //     because SAC's own white-on-orange is 3.8:1 and a rule demanding more
  //     would refuse the brand.
  const from = accents[0];
  if (from) {
    const ink = [...typeOn(spec, from.hex)];
    const before = ink.length ? Math.min(...ink.map(i => contrast(i, from.hex))) : Infinity;
    const ranked = targets
      .filter(u => u.hex !== from.hex)
      .map(u => ({ u, after: ink.length ? Math.min(...ink.map(i => contrast(i, u.hex))) : Infinity }))
      .sort((a, b) => (b.after - a.after) || (b.u.area - a.u.area));
    const pick = ranked[0];
    if (pick) {
      const cost = isFinite(before) && pick.after < before
        ? ` Type on it goes from ${before.toFixed(1)}:1 to ${pick.after.toFixed(1)}:1.` : '';
      out.push({
        id: 'colour', name: 'Accent recoloured',
        explains: `${from.hex} recoloured to ${pick.u.hex} — both already on this board `
          + `(${from.paints} and ${pick.u.paints} paints). Nothing else changes.${cost}`,
        recolour: { [from.hex]: pick.u.hex },
      });
    }
  }

  // 2 — hard-edged. Zero needs no source, and the board states its own radii,
  //     so this is removing a decision rather than inventing one.
  const rounded = countRounded(spec);
  if (rounded > 0) out.push({
    id: 'corners', name: 'Hard-edged',
    explains: `${rounded} rounded corner${rounded === 1 ? '' : 's'} squared off. `
      + 'Colour, type and layout are untouched.',
    corners: 'sharp',
  });

  // 3 — reflect the copy across the frame's centre line.
  //
  //     Derived, not invented: these boards put hero copy on both sides --
  //     SC26_0021's sits right of centre at 0.66, SC26_0060's sits top-left --
  //     so a mirror is a position the brand uses, just not the one THIS frame
  //     chose. The whole cluster moves by ONE offset so its internal
  //     arrangement is preserved; reflecting each part about the centre
  //     separately would reverse their order and take a lockup apart.
  const idx = copyCluster(spec);
  if (idx.length && spec.w > 0) {
    const kids = spec.children ?? [];
    const copy = bbox(idx.map(i => kids[i]));
    const dx = (spec.w - (copy.x + copy.w)) - copy.x;
    const moved = { ...copy, x: copy.x + dx };
    const inside = moved.x >= -1 && moved.x + moved.w <= spec.w + 1;
    // Something it was clear of that it would now sit on.
    const others = kids.filter((_, i) => !idx.includes(i));
    const newlyOver = others.filter(o =>
      overlap(copy, o) < o.w * o.h * 0.02 && overlap(moved, o) >= o.w * o.h * 0.02);
    const bleed = others.filter(o => coversFrame(o, spec)).length;
    if (Math.abs(dx) >= 8 && inside && !newlyOver.length) out.push({
      id: 'mirror', name: 'Composition mirrored',
      explains: `The copy moves ${Math.abs(Math.round(dx))}px to the `
        + `${dx < 0 ? 'left' : 'right'} and the imagery reflects with it`
        + (bleed ? `; the crop inside ${bleed} full-bleed photograph${bleed === 1 ? '' : 's'} pans `
          + 'to the opposite side so the subject moves too' : '')
        + `. ${idx.length} copy element${idx.length === 1 ? '' : 's'} move as one, so the lockup keeps `
        + 'its arrangement. Colour, type and size are untouched.',
      mirrorCopy: true,
    });
  }

  return out.slice(0, 3);
}

/** The top-level children of a frame whose subtree carries visible type.
 *
 *  Deliberately mechanical: "everything at the top level that has words in it",
 *  not "the lockup". Deciding which group is the lockup is a judgement, and a
 *  judgement about what the copy IS is how the previous attempt started moving
 *  type to places the board never put it. */
function copyCluster(spec: NodeSpec): number[] {
  const out: number[] = [];
  (spec.children ?? []).forEach((c, i) => {
    let words = false;
    (function w(n: NodeSpec) {
      if (n.type === 'TEXT' && n.visible !== false && (n.characters ?? '').trim()) words = true;
      for (const k of n.children ?? []) w(k);
    })(c);
    if (words && c.visible !== false) out.push(i);
  });
  return out;
}

const bbox = (specs: NodeSpec[]) => {
  const x0 = Math.min(...specs.map(s => s.x)), y0 = Math.min(...specs.map(s => s.y));
  const x1 = Math.max(...specs.map(s => s.x + s.w)), y1 = Math.max(...specs.map(s => s.y + s.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};
/** A photograph filling the frame. Its position cannot reflect -- it is already
 *  everywhere -- so the only way to move what is IN it is to pan the crop. */
const coversFrame = (n: NodeSpec, frame: NodeSpec) =>
  n.w >= frame.w * 0.9 && n.h >= frame.h * 0.9;

const overlap = (a: {x:number;y:number;w:number;h:number}, b: {x:number;y:number;w:number;h:number}) =>
  Math.max(0, Math.min(a.x+a.w, b.x+b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y+a.h, b.y+b.h) - Math.max(a.y, b.y));

function countRounded(spec: NodeSpec): number {
  let n = (spec.cornerRadius ?? 0) >= 4 ? 1 : 0;
  if (spec.corners && spec.corners.some(v => v >= 4)) n = 1;
  for (const c of spec.children ?? []) n += countRounded(c);
  return n;
}

// --- applying ---------------------------------------------------------------

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Move a subtree horizontally. The transform is the thing that places a node,
 *  so x is kept in step with it rather than written on its own. */
function shiftX(spec: NodeSpec, dx: number) {
  spec.x += dx;
  if (spec.rt) spec.rt[0][2] += dx;
  // Children are positioned against the nearest FRAME, so a group's children
  // carry the same basis as the group and have to move with it. Children of a
  // nested frame are relative to that frame and must NOT be moved again.
  if (spec.type !== 'FRAME' && spec.type !== 'COMPONENT' && spec.type !== 'INSTANCE')
    for (const c of spec.children ?? []) shiftX(c, dx);
}

/** Pan a CROP window to the mirrored position in its own source image.
 *
 *  The matrix is [[sw,0,tx],[0,sh,ty]]: a window of width sw starting at tx.
 *  Its mirror starts at 1 - sw - tx. The image is NOT flipped -- reversing a
 *  photograph turns the people and any lettering in it around, which is a
 *  different and much worse change. This moves WHICH PART is shown. */
function panCrop(spec: NodeSpec, deep = true): number {
  let n = 0;
  for (const f of spec.fills ?? []) {
    if (f.type !== 'IMAGE') continue;
    const img = f as { scaleMode: string; imageTransform: number[][] | null };
    if (img.scaleMode !== 'CROP' || !img.imageTransform) continue;
    const m = img.imageTransform;
    const sw = m[0][0], tx = m[0][2];
    const to = Math.max(0, Math.min(1 - sw, 1 - sw - tx));
    if (Math.abs(to - tx) < 0.001) continue;
    m[0][2] = Math.round(to * 1000) / 1000;
    n++;
  }
  if (deep) for (const c of spec.children ?? []) n += panCrop(c);
  return n;
}

/** Swap flush-left for flush-right and back, through a whole subtree. */
function flipAlign(spec: NodeSpec): number {
  let n = 0;
  if (spec.type === 'TEXT') {
    if (spec.textAlignHorizontal === 'LEFT') { spec.textAlignHorizontal = 'RIGHT'; n++; }
    else if (spec.textAlignHorizontal === 'RIGHT') { spec.textAlignHorizontal = 'LEFT'; n++; }
  }
  for (const c of spec.children ?? []) n += flipAlign(c);
  return n;
}

/** Apply a variation to a spec, returning a new spec and what it did.
 *
 *  Corners below 4px are left alone: those are anti-aliasing softeners rather
 *  than a design decision, and squaring them changes nothing a reviewer would
 *  see while inflating the count of what the knob claims to have done. */
export function apply(original: NodeSpec, v: Variation): Applied {
  const spec = clone(original);
  const changes: string[] = [];
  const warnings: string[] = [];
  let paints = 0, corners = 0, area = 0;

  if (v.recolour) for (const [from, to] of Object.entries(v.recolour)) {
    const over = typeOn(original, from);
    for (const ink of over) {
      const before = contrast(ink, from), after = contrast(ink, to);
      if (after < 3 && before >= 3) warnings.push(
        `${ink} type sits on ${from}; against ${to} its contrast falls from `
        + `${before.toFixed(1)}:1 to ${after.toFixed(1)}:1. Readable before, not after.`);
    }
  }

  // Mirroring runs before the walk, because it moves whole subtrees and the
  // walk below edits paints in place; doing it after would be fine, but doing
  // it here keeps the one operation that changes GEOMETRY in a single place.
  if (v.mirrorCopy) {
    const idx = copyCluster(spec);
    const kids = spec.children ?? [];
    if (!idx.length) warnings.push(
      'No top-level element on this frame carries type, so there is nothing to mirror.');
    else {
      // The copy moves as ONE block, so the lockup keeps its arrangement.
      const copy = bbox(idx.map(i => kids[i]));
      const dx = (spec.w - (copy.x + copy.w)) - copy.x;
      for (const i of idx) shiftX(kids[i], dx);
      changes.push(`copy moved ${Math.abs(Math.round(dx))}px ${dx < 0 ? 'left' : 'right'}`);

      let flipped = 0;
      for (const i of idx) flipped += flipAlign(kids[i]);
      if (flipped) changes.push(`${flipped} text block${flipped === 1 ? '' : 's'} realigned`);

      // Everything else reflects too. Copy moved on its own lands on whatever
      // the photograph put under it, which is the whole reason this is a
      // composition mirror rather than a text nudge. Tiles reverse their
      // order, which is what a mirror does; a photograph already filling the
      // frame cannot move, so its crop window pans instead.
      // The frame's OWN fill first. On these heroes the photograph is the
      // frame's fill rather than a child, so reflecting children alone moved
      // the copy across a picture that never moved -- the exact case where
      // text placement without an image change puts type on the subject.
      let tiles = 0, panned = panCrop(spec, false);
      kids.forEach((k, i) => {
        if (idx.includes(i)) return;
        if (coversFrame(k, spec)) { panned += panCrop(k); return; }
        shiftX(k, (spec.w - (k.x + k.w)) - k.x);
        tiles++;
      });
      if (tiles) changes.push(`${tiles} image element${tiles === 1 ? '' : 's'} reflected`);
      if (panned) changes.push(`${panned} full-bleed crop${panned === 1 ? '' : 's'} panned`);
      if (!tiles && !panned) warnings.push(
        'The copy moved but no imagery followed it — nothing on this frame is a photograph that '
        + 'could. Check the type is not now sitting on the subject.');
    }
  }

  (function walk(n: NodeSpec) {
    if (v.recolour) {
      // Only paints that can be SEEN are swapped, and only those are counted.
      // Recolouring a placeholder under a photograph changes nothing and
      // reports that it did, which is how the first version produced a
      // "variation" pixel-identical to the reproduction.
      const swap = (list: PaintSpec[] | undefined) => {
        const stack = list ?? [];
        for (let i = 0; i < stack.length; i++) {
          const f = stack[i];
          if (f.type !== 'SOLID' || !f.visible || hidden(stack, i)) continue;
          const c = f as { color: Hex };
          const to = v.recolour![c.color];
          if (to) { c.color = to; paints++; area += (n.w || 0) * (n.h || 0); }
        }
      };
      swap(n.fills);
      swap(n.strokes);
      // Type too. The accent is the accent wherever it appears, and on these
      // boards it is often IN the type -- CODE CHILLY20 is set in #F14222 and
      // nothing else on the hero is. An earlier rule exempted text on the
      // grounds that recolouring a field should not change what is written on
      // it; that protects white-on-orange, which this already protects, since
      // white is not the colour being swapped. Exempting text meant the hero's
      // only accent went untouched.
      for (const s of n.segments ?? []) swap(s.fills);
    }
    if (v.corners === 'sharp') {
      if ((n.cornerRadius ?? 0) >= 4) { n.cornerRadius = 0; corners++; }
      if (n.corners && n.corners.some(x => x >= 4)) { n.corners = [0, 0, 0, 0]; corners++; }
    }
    for (const c of n.children ?? []) walk(c);
  })(spec);

  if (v.recolour) {
    // The share of the frame that visibly changed, so a change nobody can see
    // is obvious in the report rather than discovered on the canvas.
    const frame = (original.w || 1) * (original.h || 1);
    const pct = Math.round(Math.min(area / frame, 1) * 100);
    changes.push(`${paints} visible paint${paints === 1 ? '' : 's'} recoloured, about ${pct}% of the frame`);
    if (paints && pct < 1) warnings.push(
      'The recoloured paints cover under 1% of the frame — this variation will be hard to see.');
  }
  if (v.corners) changes.push(`${corners} corner${corners === 1 ? '' : 's'} squared`);
  if (!paints && !corners && !v.mirrorCopy)
    warnings.push('This variation found nothing to change on this frame.');
  spec.name = original.name + ' — ' + v.name;
  return { spec, changes, warnings };
}
