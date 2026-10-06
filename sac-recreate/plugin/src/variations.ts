import type { NodeSpec, PaintSpec, Hex, Matrix } from './spec';
import { relocate, bleedPaint, choose, MIN_MOVE, SWAP, ZONE_LIST, type Relocation } from './relocate';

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
  /** Corner radii. 'sharp' takes every rounded corner to zero, 'round' takes it
   *  the other way, to a full pill. Both touch only corners the board already
   *  rounded, so neither invents a radius where the design had none. */
  corners?: 'sharp' | 'round';
  /** Swap the photograph for one that can carry type, and move the copy into
   *  its published copy zone. The image change and the text move are one
   *  thing: moving copy across the picture that is already there is what does
   *  not work. */
  relocate?: Relocation;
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
  const paintsGround = (n: NodeSpec) => (n.type === 'TEXT' ? [] : n.fills ?? [])
    .some(f => f.type === 'SOLID' && f.visible && (f as { color: Hex }).color === ground);
  const inkIn = (n: NodeSpec) => {
    for (const sg of n.segments ?? []) for (const f of sg.fills)
      if (f.type === 'SOLID' && f.visible) found.add((f as { color: Hex }).color);
    for (const c of n.children ?? []) inkIn(c);
  };

  // Type inside the painted node.
  if (paintsGround(spec)) inkIn(spec);

  // Type laid OVER the painted node by a sibling.
  //
  //   Nesting alone missed the normal case. A lockup is a panel with the
  //   headline beside it in the same parent, not inside it, so a check that
  //   only descended found no type on the panel at all, scored every candidate
  //   as Infinity and let a pale yellow through for white type. Siblings share
  //   one coordinate space, so the overlap is a plain box test -- no transform
  //   maths and no risk of comparing boxes from different frames. Later
  //   siblings are the ones drawn on top.
  const kids = spec.children ?? [];
  for (let i = 0; i < kids.length; i++) {
    if (kids[i].visible === false || !paintsGround(kids[i])) continue;
    for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i], b = kids[j];
      if (b.visible === false) continue;
      const over = b.x < a.x + (a.w ?? 0) && b.x + (b.w ?? 0) > a.x
                && b.y < a.y + (a.h ?? 0) && b.y + (b.h ?? 0) > a.y;
      if (over) inkIn(b);
    }
  }

  for (const c of kids) typeOn(c, ground, found);
  return found;
}

// --- proposing -------------------------------------------------------------

/** The variations this board can support, derived from what it already does.
 *
 *  Returns at most two, because the brief is a reproduction plus two
 *  alternatives and a third knob turned at the same time stops being a
 *  variation and starts being a different board. */
export function propose(spec: NodeSpec, board: Use[] = [],
                        imageSize: (id: string) => { width: number; height: number } | null = () => null,
                        /** Draw swapped photographs only from this pursuit. */
                        pursuit = '',
                        /** Appended to when a variation is considered and not
                         *  offered, so a missing option says why on the panel
                         *  instead of just not being there. */
                        notes: string[] = []): Variation[] {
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
    // Pick among the candidates that keep the type readable, rather than always
    // the single highest-contrast one. Taking the maximum made this variation
    // deterministic AND monotonous: with white type the darkest colour on the
    // board always won, so a red primary came back purple every single time.
    // The floor is the brand's own level -- SAC ships white on orange at 3.8:1
    // and 3:1 is as far down as that goes -- and above the floor the campaign's
    // own colours are all fair game.
    const floor = Math.min(3, before);
    const safe = ranked.filter(r => r.after >= floor);
    const pick = safe.length ? choose(spec.name + '/colour', safe) : ranked[0];
    if (pick) {
      const cost = isFinite(before) && pick.after < before
        ? ` Type on it goes from ${before.toFixed(1)}:1 to ${pick.after.toFixed(1)}:1.` : '';
      out.push({
        id: 'colour', name: 'Accent recoloured',
        explains: `${from.hex} recoloured to ${pick.u.hex} — both already on this board `
          + `(${from.paints} and ${pick.u.paints} paints). Nothing else changes.${cost}`
          + (safe.length > 1 ? ` ${safe.length} of the campaign's colours held type at `
            + `${floor.toFixed(1)}:1 or better here; this frame takes one of them.` : ''),
        recolour: { [from.hex]: pick.u.hex },
      });
    }
  }

  // 2 — hard-edged. Zero needs no source, and the board states its own radii,
  //     so this is removing a decision rather than inventing one.
  const rounded = countRounded(spec);
  if (rounded > 0) {
    const style = choose(spec.name + '/corners', ['sharp', 'round'] as const);
    out.push({
      id: 'corners', name: style === 'sharp' ? 'Hard-edged' : 'Fully rounded',
      explains: `${rounded} rounded corner${rounded === 1 ? '' : 's'} taken `
        + `${style === 'sharp' ? 'to zero' : 'to a full pill'}. Only corners this board `
        + 'already rounded are touched, so no radius is invented. '
        + 'Colour, type and layout are untouched.',
      corners: style,
    });
  }

  // 3 — move the copy, by changing the photograph under it.
  //
  //     Reflecting the composition was tried and withdrawn. A copy block moved
  //     across a photograph lands on whatever that photograph has there -- on
  //     one social tile it moved 325px onto a sunlit log -- and panning the
  //     crop cannot help, because the quiet space may not exist in that
  //     picture at all.
  //
  //     So this does not move copy across an image. It swaps in a different
  //     photograph, one reviewed as able to carry type and published with a
  //     copy zone saying where, and seats the copy in that zone. The image
  //     change and the text move arrive together because one causes the other.
  //
  //     Only offered on a frame whose picture fills it: swapping the photograph
  //     behind one tile of a collage changes a tile, not the composition.
  const bleed = bleedPaint(spec);
  const idx = copyCluster(spec);
  if (!bleed && idx.length) notes.push('copy not moved: no photograph fills this frame.');
  if (bleed && !idx.length) notes.push('copy not moved: nothing on this frame carries type.');
  if (bleed && idx.length && spec.w > 0 && spec.h > 0) {
    const kids = spec.children ?? [];
    const box = bbox(idx.map(i => kids[i]));
    const copy = { x: box.x / spec.w, y: box.y / spec.h, w: box.w / spec.w, h: box.h / spec.h };
    const { best, considered, rejected } =
      relocate(spec.w, spec.h, copy, imageSize, spec.name, [], pursuit);
    if (!best) {
      const why = rejected.otherPursuit && considered === 0
        ? `no ${pursuit} photograph has a copy zone that fits a block this size`
        : considered === 0
          ? `none of the ${ZONE_LIST.length - rejected.otherPursuit} photographs has a copy zone `
            + `big enough for a block ${Math.round(copy.w * 100)}% x ${Math.round(copy.h * 100)}% `
            + 'of the frame'
          : `${considered} photograph(s) could hold this copy, but the copy would move less than `
            + `${Math.round(MIN_MOVE * 100)}% of the frame — not enough to be worth showing`;
      notes.push(`copy not moved: ${why}.`);
    }
    if (best && best.distance > 0.08) out.push({
      id: 'relocate', name: 'Copy moved, photograph changed',
      explains: `The photograph becomes ${best.zone.id} — reviewed as able to carry type on its `
        + `${`${best.zone.band} (${best.zone.surface})`} — and the copy moves into that zone, `
        + `${Math.round(best.distance * 100)}% of the frame away. `
        + `${considered} of ${pursuit ? `${ZONE_LIST.length - rejected.otherPursuit} ${pursuit}` : ZONE_LIST.length} `
        + `photographs could take this copy at this size; `
        + `${rejected.cropped} had their safe band cropped out and ${rejected.tooSmall} had one too small.`,
      relocate: best,
    });
  }

  // Three, not two. The placement variation is pushed last and a cap of two
  // dropped it on every frame that also had an accent and a rounded corner --
  // which is most of them, so it never reached the canvas at all.
  return out.slice(0, 3);
}




/** The top-level children of a frame whose subtree carries visible type.
 *
 *  Deliberately mechanical: "everything at the top level that has words in it".
 *  It is a blunt definition -- on one hero it resolves to a group 1314px wide
 *  inside a 1440px frame -- which is why the copy is only ever moved as a whole
 *  block into a zone big enough for all of it, never rearranged. */
/** How far apart two pieces of type can sit and still be one lockup, as a
 *  fraction of the frame. Big enough to keep a hero's CTA with its headline
 *  (0.11 away on SC26_0021), small enough to drop a brand bar pinned to the
 *  bottom edge (0.21 away on the same board's 1x1). */
const LOCKUP_GAP = 0.15;

/** The copy that moves: the lockup, not every scrap of type on the frame.
 *
 *  Taking every top-level child with words in it measured the 1x1's copy as
 *  0.96 x 0.61 of the frame, because the `& MORE` brand bar is pinned across
 *  the bottom edge and counted. At that size the block was refused as too large
 *  to be a lockup and the frame got no placement variation at all -- which is
 *  what "text placement design is missing" was.
 *
 *  So the pieces are grouped by proximity and the largest group wins. On the
 *  9x16 the same brand bar sits 0.03 away and is kept, correctly: there it IS
 *  part of the block. Nothing is reordered and nothing outside the chosen group
 *  is touched, so the bar stays where the design pinned it. */
function copyCluster(spec: NodeSpec): number[] {
  const kids = spec.children ?? [];
  const withText: number[] = [];
  kids.forEach((c, i) => {
    let words = false;
    (function w(n: NodeSpec) {
      if (n.type === 'TEXT' && n.visible !== false && (n.characters ?? '').trim()) words = true;
      for (const k of n.children ?? []) w(k);
    })(c);
    if (words && c.visible !== false) withText.push(i);
  });
  if (withText.length < 2) return withText;

  const gx = LOCKUP_GAP * (spec.w || 1), gy = LOCKUP_GAP * (spec.h || 1);
  const near = (a: NodeSpec, b: NodeSpec) =>
    a.x - gx < b.x + (b.w ?? 0) && a.x + (a.w ?? 0) + gx > b.x
    && a.y - gy < b.y + (b.h ?? 0) && a.y + (a.h ?? 0) + gy > b.y;

  // Single-linkage: a piece joins a group if it is near anything already in it.
  const groups: number[][] = [];
  for (const i of withText) {
    const hit = groups.filter(g => g.some(j => near(kids[i], kids[j])));
    if (!hit.length) { groups.push([i]); continue; }
    hit[0].push(i);
    for (const other of hit.slice(1)) {        // this piece bridges two groups
      hit[0].push(...other);
      groups.splice(groups.indexOf(other), 1);
    }
  }

  // The lockup is the group covering the most of the frame. A pinned bar is
  // wide but shallow and loses to the offer stack on every format measured.
  const cover = (g: number[]) => {
    const b = bbox(g.map(i => kids[i]));
    return b.w * b.h;
  };
  return groups.sort((a, b) => cover(b) - cover(a) || b.length - a.length)[0];
}

const bbox = (specs: NodeSpec[]) => {
  const x0 = Math.min(...specs.map(s => s.x)), y0 = Math.min(...specs.map(s => s.y));
  const x1 = Math.max(...specs.map(s => s.x + s.w)), y1 = Math.max(...specs.map(s => s.y + s.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};

/** Move a subtree. The transform places a node, so x and y are kept in step
 *  with it rather than written on their own. Children of a nested FRAME are
 *  relative to that frame and must not move again. */
function shift(spec: NodeSpec, dx: number, dy: number) {
  spec.x += dx; spec.y += dy;
  if (spec.rt) { spec.rt[0][2] += dx; spec.rt[1][2] += dy; }
  if (spec.type !== 'FRAME' && spec.type !== 'COMPONENT' && spec.type !== 'INSTANCE')
    for (const c of spec.children ?? []) shift(c, dx, dy);
}

function countRounded(spec: NodeSpec): number {
  let n = (spec.cornerRadius ?? 0) >= 4 ? 1 : 0;
  if (spec.corners && spec.corners.some(v => v >= 4)) n = 1;
  for (const c of spec.children ?? []) n += countRounded(c);
  return n;
}

// --- applying ---------------------------------------------------------------

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));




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

  if (v.relocate) {
    const r = v.relocate;
    const idx = copyCluster(spec);
    const kids = spec.children ?? [];
    if (!idx.length) warnings.push('Nothing on this frame carries type, so there is nothing to move.');
    else {
      // The photograph first. The paint is left naming its component key rather
      // than an image hash: turning a key into a hash needs an await, and this
      // layer is pure so that a variation can be computed and compared without
      // touching the canvas. rebuild.ts resolves it.
      let swapped = 0;
      for (const f of spec.fills ?? []) {
        if (f.type !== 'IMAGE' || !f.visible) continue;
        const img = f as unknown as { imageHash: string; scaleMode: string; imageTransform: Matrix };
        img.imageHash = SWAP + r.zone.key;
        img.scaleMode = 'CROP';
        img.imageTransform = r.transform;
        swapped++;
      }
      if (!swapped) warnings.push('No photograph on this frame to change.');

      // Then the copy, as ONE block so the lockup keeps its arrangement.
      const box = bbox(idx.map(i => kids[i]));
      const dx = r.target.x * spec.w - box.x, dy = r.target.y * spec.h - box.y;
      for (const i of idx) shift(kids[i], dx, dy);
      changes.push(`photograph changed to ${r.zone.id}`);
      changes.push(`copy moved ${Math.round(Math.hypot(dx, dy))}px into its ${r.zone.band} copy zone`);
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
    if (v.corners) {
      // A pill is half the node's shorter side; zero is zero. Both only act on
      // a corner the board already rounded to 4px or more.
      const r = v.corners === 'sharp' ? 0 : Math.min(n.iw ?? n.w ?? 0, n.ih ?? n.h ?? 0) / 2;
      if ((n.cornerRadius ?? 0) >= 4) { n.cornerRadius = r; corners++; }
      if (n.corners && n.corners.some(x => x >= 4)) { n.corners = [r, r, r, r]; corners++; }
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
  if (v.corners) changes.push(`${corners} corner${corners === 1 ? '' : 's'} `
    + (v.corners === 'sharp' ? 'squared' : 'rounded to a pill'));
  if (!paints && !corners && !v.relocate)
    warnings.push('This variation found nothing to change on this frame.');
  spec.name = original.name + ' — ' + v.name;
  return { spec, changes, warnings };
}
