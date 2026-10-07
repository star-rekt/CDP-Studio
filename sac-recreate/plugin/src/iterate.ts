/** Names that are never a photograph, whatever shape they are. */
const CHROME = /iphone|browser|device|screen|mock|logo|powered by|\b1:1\b|product|pli\b|badge|star|header|footer|\bnav\b|icon|avatar/i;

/** Whether an image fill on this node is photography worth replacing.
 *
 *  Names catch most of it, but not all: a page header carried an exported
 *  asset named 23D8BDEF-41C9-41 and took a landscape photograph into a 634x85
 *  strip. So shape decides too. A photograph on these boards is a reasonable
 *  share of its frame and roughly rectangular; chrome is a thin bar, a small
 *  mark or a sliver. The frame's own fill is the bleed photograph however thin
 *  the frame itself happens to be. */
export function isPhotography(path: string, w: number, h: number,
                              frameArea: number, isRoot: boolean,
                              backsType = false): boolean {
  if (CHROME.test(path)) return false;
  if (isRoot) return true;
  // A shape grouped WITH the type it sits behind is a copy plate, not a
  // picture.
  //
  //   SC26_0058's email hero puts its headline on a ticket, and the ticket is
  //   a boolean operation named 'Subtract' -- 774x372, 29% of the frame,
  //   aspect 2.1. It clears every size rule there is and its name says
  //   nothing, so a photograph was being swapped into the plate behind
  //   'EXTRA 20% OFF' and the CTA ended up over somebody's legs.
  //
  //   Shape could not tell them apart, and no list of names would have: the
  //   structure is what says it. The plate and its type are grouped together
  //   --
  //       Group 2920 -> Subtract (the plate)
  //                  -> Group 2916 -> 'EXTRA 20% OFF'
  //   -- so a node whose own group also holds text is backing that text. The
  //   root is excluded because every board has type SOMEWHERE inside it, and
  //   a photo tile sitting directly on the root is a picture, not a plate.
  if (backsType) return false;
  const share = (w * h) / Math.max(1, frameArea);
  const aspect = Math.max(w / Math.max(1, h), h / Math.max(1, w));
  return share >= 0.06 && aspect <= 5;
}

/** Design iterations, applied to a placed instance.
 *
 *  An instance of a published board can be overridden without detaching: a
 *  fill, a corner radius or an image hash set on a descendant is an override,
 *  not a change to the component. So the iterations are the same three the
 *  rebuild path offers -- recolour, corners, photograph -- but applied to the
 *  real artwork rather than to a reconstruction of it. Nothing is rebuilt, so
 *  nothing can come back skewed or flattened.
 */
import { contrast } from './variations';
import { ZONE_LIST, pursuitOf, choose } from './relocate';

const hex = (c: RGB) => '#' + [c.r, c.g, c.b]
  .map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const rgb = (h: string) => ({
  r: parseInt(h.slice(1, 3), 16) / 255,
  g: parseInt(h.slice(3, 5), 16) / 255,
  b: parseInt(h.slice(5, 7), 16) / 255 });

/** A colour worth treating as an accent: not near-white, near-black or grey. */
function isAccent(h: string) {
  const { r, g, b } = rgb(h);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return max - min > 0.12 && max > 0.12 && min < 0.96;
}

function descendants(root: SceneNode): SceneNode[] {
  const out: SceneNode[] = [];
  (function w(n: SceneNode) { out.push(n); if ('children' in n) (n as ChildrenMixin).children.forEach(w as never); })(root);
  return out;
}

/** Every solid colour on the instance, commonest area first. */
export function paletteOf(root: SceneNode) {
  const seen = new Map<string, { hex: string; area: number; onText: boolean }>();
  for (const n of descendants(root)) {
    const area = (n.width || 0) * (n.height || 0);
    const fills = ('fills' in n && Array.isArray((n as GeometryMixin).fills))
      ? (n as GeometryMixin).fills as Paint[] : [];
    for (const f of fills) {
      if (f.type !== 'SOLID' || f.visible === false) continue;
      const h = hex(f.color);
      const u = seen.get(h) ?? { hex: h, area: 0, onText: false };
      u.area += area; if (n.type === 'TEXT') u.onText = true;
      seen.set(h, u);
    }
  }
  return [...seen.values()].sort((a, b) => b.area - a.area);
}

/** Recolour the dominant accent to another colour the board already uses. */
export function recolour(root: SceneNode, seed: string): string[] {
  const pal = paletteOf(root);
  const accents = pal.filter(u => isAccent(u.hex) && !u.onText);
  const from = accents[0];
  if (!from) return ['nothing on this board reads as an accent, so there is nothing to recolour'];
  const ink = pal.filter(u => u.onText).map(u => u.hex);
  const floor = 3;
  const safe = pal.filter(u => u.hex !== from.hex && isAccent(u.hex)
    && (!ink.length || Math.min(...ink.map(i => contrast(i as never, u.hex as never))) >= floor));
  if (!safe.length) return [`${from.hex} has no alternative on this board that keeps type readable`];
  const to = choose(seed, safe);

  let n = 0;
  for (const node of descendants(root)) {
    if (!('fills' in node) || !Array.isArray((node as GeometryMixin).fills)) continue;
    const fills = [...(node as GeometryMixin).fills as Paint[]];
    let hit = false;
    for (let i = 0; i < fills.length; i++) {
      const f = fills[i];
      if (f.type !== 'SOLID' || f.visible === false || hex(f.color) !== from.hex) continue;
      fills[i] = { ...f, color: rgb(to.hex) } as Paint; hit = true;
    }
    if (hit) { (node as GeometryMixin).fills = fills; n++; }
  }
  return [`${from.hex} recoloured to ${to.hex} on ${n} node(s) — both already on this board`];
}

/** Square off every rounded corner, or take it to a full pill. */
export function corners(root: SceneNode, mode: 'sharp' | 'round'): string[] {
  let n = 0;
  for (const node of descendants(root)) {
    if (!('cornerRadius' in node)) continue;
    const r = (node as RectangleNode).cornerRadius;
    if (typeof r !== 'number' || r < 4) continue;
    try {
      (node as RectangleNode).cornerRadius = mode === 'sharp'
        ? 0 : Math.min(node.width, node.height) / 2;
      n++;
    } catch { /* locked by the component */ }
  }
  return [`${n} rounded corner${n === 1 ? '' : 's'} taken ${mode === 'sharp' ? 'to zero' : 'to a pill'}`];
}

/** Change the photography to another pursuit from the published gallery. */
/** @param offset  which copy of the same format this is. Hashing a seed gives
 *    collisions -- seven sends over a six-photograph cluster came out as five
 *    distinct pictures and two repeats -- so the pool is ROTATED by the copy's
 *    index instead. Consecutive copies then differ by construction, and only a
 *    run longer than the cluster repeats at all. */
/** Is there any type inside this node? */
function holdsText(n: BaseNode): boolean {
  if (n.type === 'TEXT') return true;
  if (!('children' in n)) return false;
  for (const c of (n as ChildrenMixin).children) if (holdsText(c)) return true;
  return false;
}

export async function photos(root: SceneNode, pursuit: string, seed: string,
                             offset = 0): Promise<string[]> {
  const pool = ZONE_LIST.filter(z => !pursuit || pursuitOf(z.id) === pursuit);
  const picked = pool.length ? pool : ZONE_LIST;
  const turn = ((offset % picked.length) + picked.length) % picked.length;
  const use = turn ? [...picked.slice(turn), ...picked.slice(0, turn)] : picked;
  const notes: string[] = [];
  if (pursuit && !pool.length) notes.push(`no ${pursuit} photographs; the whole pool was used`);

  // What counts as photography, and what does not.
  //
  //   Names catch most of it -- iPhone, Browser, the 1:1 product tiles -- but
  //   not all: a page header carried an exported asset named 23D8BDEF-41C9-41
  //   and took a landscape photograph into a 634x85 strip. So shape decides
  //   too. A photograph on these boards is a reasonable share of its frame and
  //   roughly rectangular; chrome is a thin bar, a small mark or a sliver.
  const frameArea = Math.max(1, (root.width || 1) * (root.height || 1));
  const cache = new Map<string, string | null>();
  let n = 0, skipped = 0;
  for (const node of descendants(root)) {
    if (!('fills' in node) || !Array.isArray((node as GeometryMixin).fills)) continue;
    const fills = [...(node as GeometryMixin).fills as Paint[]];
    if (!fills.some(f => f.type === 'IMAGE' && f.visible !== false)) continue;

    let path = node.name, p: BaseNode | null = node.parent;
    for (let i = 0; i < 4 && p; i++) { path += ' / ' + p.name; p = p.parent; }
    // Does this node's own group also hold type? The root does not count --
    // every board has text somewhere in it.
    const par = node.parent;
    const backsType = !!par && par !== root && par.type !== 'PAGE' && holdsText(par);
    if (!isPhotography(path, node.width, node.height, frameArea, node === root, backsType)) {
      skipped++; continue;
    }

    const zone = choose(seed + node.id + n, use);
    if (!cache.has(zone.key)) {
      let h: string | null = null;
      try {
        const comp = await figma.importComponentByKeyAsync(zone.key);
        (function w(x: BaseNode) {
          if (h) return;
          if ('fills' in x && Array.isArray((x as GeometryMixin).fills))
            for (const f of (x as GeometryMixin).fills as Paint[])
              if (f.type === 'IMAGE' && f.imageHash && f.visible !== false) { h = f.imageHash; return; }
          if ('children' in x) (x as ChildrenMixin).children.forEach(w);
        })(comp);
      } catch { h = null; }
      cache.set(zone.key, h);
    }
    const hash = cache.get(zone.key);
    if (!hash) continue;
    for (let i = 0; i < fills.length; i++) {
      const f = fills[i];
      if (f.type !== 'IMAGE' || f.visible === false) continue;
      // FILL, not the board's own CROP: that matrix was measured against the
      // picture being replaced and skews any other.
      fills[i] = { type: 'IMAGE', scaleMode: 'FILL', imageHash: hash,
                   visible: true, opacity: f.opacity ?? 1 } as Paint;
    }
    (node as GeometryMixin).fills = fills; n++;
  }
  notes.push(`${n} photograph(s) changed${skipped ? `, ${skipped} left alone as chrome or product` : ''}`);
  return notes;
}
