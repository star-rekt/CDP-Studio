/** Putting a brief's words and pictures into a captured board.
 *
 *  This does not lay anything out. The capture already holds the real frame --
 *  every node, transform, font, colour and vector of a board that shipped --
 *  and reproducing it is a solved problem. All that changes is the text the
 *  brief determines and the photographs.
 *
 *  Text is rewritten per STYLED SEGMENT, not per node. A node reading 'UP TO
 *  70 % OFF' may carry three sizes across it; replacing the whole string with
 *  one style would flatten the lockup. Each segment's own characters are
 *  rewritten and the offsets recomputed, so styling survives exactly.
 */
import type { NodeSpec, SegmentSpec } from './spec';
import type { Brief } from './brief';
import { SWAP, ZONE_LIST, pursuitOf, choose } from './relocate';

export type Refill = { changes: string[]; texts: number; photos: number };

/** Rewrite one run of text. Only what the brief actually decides is touched;
 *  everything else is left exactly as the board had it. */
function rewrite(s: string, brief: Brief): string {
  let out = s;

  // The offer percentage. The board's own wording and case are kept -- 'UP TO',
  // '% OFF', the spacing around it -- and only the number changes.
  const pct = brief.offer.match(/(\d{1,2})\s*%/);
  if (pct) out = out.replace(/\d{1,2}(\s*)%/g, `${pct[1]}$1%`);

  // 'N DAYS ONLY'.
  const days = brief.duration.match(/(\d+)/);
  if (days) out = out.replace(/\b\d+(\s*[- ]?\s*days?\b)/gi, `${days[1]}$1`);

  // The code, wherever the board writes one after the word CODE.
  if (brief.code) out = out.replace(/\b(code\s*:?\s*)([A-Za-z][A-Za-z0-9]{3,})/gi,
    (_m, lead: string) => lead + brief.code);

  // The sale's name, only where the run IS the name rather than mentioning it.
  if (brief.name && /^[\s\W]*[\w'&\s]*\bsale\b[\s\W]*$/i.test(s) && !/shop/i.test(s)) {
    const name = s === s.toUpperCase() ? brief.name : titleCase(brief.name);
    out = s.replace(/[\w'&\s]*\bsale\b/i, name);
  }
  return out;
}

const titleCase = (s: string) =>
  s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase());

/** Rewrite a captured board in place, for this brief. */
export function refill(spec: NodeSpec, brief: Brief, pursuit = '', seed = ''): Refill {
  const changes: string[] = [];
  let texts = 0, photos = 0;
  const pool = ZONE_LIST.filter(z => !pursuit || pursuitOf(z.id) === pursuit);
  const photoPool = pool.length ? pool : ZONE_LIST;
  if (pursuit && !pool.length) changes.push(`no ${pursuit} photographs; the whole pool was used`);

  (function walk(n: NodeSpec, depth: number) {
    if (n.type === 'TEXT' && n.segments?.length) {
      const next = n.segments.map(sg => rewrite(sg.characters ?? '', brief));
      if (next.some((t, i) => t !== (n.segments as SegmentSpec[])[i].characters)) {
        let at = 0;
        const segs: SegmentSpec[] = n.segments.map((sg, i) => {
          const c = next[i];
          const s2 = { ...sg, characters: c, start: at, end: at + c.length };
          at += c.length;
          return s2;
        });
        const was = n.characters ?? '';
        n.segments = segs;
        n.characters = next.join('');
        texts++;
        if (changes.length < 12) changes.push(`"${was.slice(0, 28)}" → "${n.characters.slice(0, 28)}"`);
      }
    }

    // The photographs. The board's own bitmaps live in the board's file and
    // resolve nowhere else, so they are replaced by published ones either way;
    // a chosen pursuit decides which. A full-frame fill on the outermost frame
    // is left alone when the frame has imagery of its own inside it -- on these
    // boards that fill is the paper texture, not a picture.
    const inner = (n.children ?? []).some(c => (c.fills ?? []).some(f => f.type === 'IMAGE'));
    if (!(depth === 0 && inner)) {
      for (const f of n.fills ?? []) {
        if (f.type !== 'IMAGE' || f.visible === false) continue;
        const img = f as unknown as { imageHash: string | null };
        if (img.imageHash && img.imageHash.startsWith(SWAP)) continue;
        img.imageHash = SWAP + choose(seed + n.id + photos, photoPool).key;
        photos++;
      }
    }
    for (const c of n.children ?? []) walk(c, depth + 1);
  })(spec, 0);

  spec.name = `${brief.name || brief.type} · ${spec.name}`;
  return { changes, texts, photos };
}
