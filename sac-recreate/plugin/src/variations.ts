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
};

export type Applied = { spec: NodeSpec; changes: string[]; warnings: string[] };

// --- reading the board's own palette ----------------------------------------

type Use = { hex: Hex; paints: number; area: number; onText: number };

/** Every solid colour the spec uses, with how much of the board it covers.
 *  Area decides which colour is the accent: a hue used on four small marks is
 *  not the one carrying the design. */
export function palette(spec: NodeSpec, out = new Map<string, Use>()): Use[] {
  const area = (spec.w || 0) * (spec.h || 0);
  const add = (p: PaintSpec[] | undefined, onText: boolean) => {
    for (const f of p ?? []) {
      if (f.type !== 'SOLID' || !f.visible) continue;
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
export function propose(spec: NodeSpec): Variation[] {
  const pal = palette(spec);
  const accents = pal.filter(u => isAccent(u.hex));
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
    const ranked = accents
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

  return out.slice(0, 2);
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
  let paints = 0, corners = 0;

  if (v.recolour) for (const [from, to] of Object.entries(v.recolour)) {
    const over = typeOn(original, from);
    for (const ink of over) {
      const before = contrast(ink, from), after = contrast(ink, to);
      if (after < 3 && before >= 3) warnings.push(
        `${ink} type sits on ${from}; against ${to} its contrast falls from `
        + `${before.toFixed(1)}:1 to ${after.toFixed(1)}:1. Readable before, not after.`);
    }
  }

  (function walk(n: NodeSpec) {
    if (v.recolour) {
      const swap = (list: PaintSpec[] | undefined) => {
        for (const f of list ?? []) {
          if (f.type !== 'SOLID') continue;
          const c = f as { color: Hex };
          const to = v.recolour![c.color];
          if (to) { c.color = to; paints++; }
        }
      };
      swap(n.fills);
      swap(n.strokes);
      // Type keeps its own colour: recolouring the accent is a change to the
      // field, not to what is written on it.
      if (n.type !== 'TEXT') for (const s of n.segments ?? []) swap(s.fills);
    }
    if (v.corners === 'sharp') {
      if ((n.cornerRadius ?? 0) >= 4) { n.cornerRadius = 0; corners++; }
      if (n.corners && n.corners.some(x => x >= 4)) { n.corners = [0, 0, 0, 0]; corners++; }
    }
    for (const c of n.children ?? []) walk(c);
  })(spec);

  if (v.recolour) changes.push(`${paints} paint${paints === 1 ? '' : 's'} recoloured`);
  if (v.corners) changes.push(`${corners} corner${corners === 1 ? '' : 's'} squared`);
  if (!paints && !corners) warnings.push('This variation found nothing to change on this frame.');
  spec.name = original.name + ' — ' + v.name;
  return { spec, changes, warnings };
}
