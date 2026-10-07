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

/** Rewrite a board that is already on the canvas.
 *
 *  A linked board arrives as a published component, imported by key and
 *  detached. It is the real frame, not a reconstruction of one, so there is
 *  nothing to rebuild -- the words are edited in place and the photographs
 *  swapped. Fonts must already be loaded; Figma refuses a write to an unloaded
 *  face whatever is installed.
 */
export async function refillLive(
  root: SceneNode, brief: Brief, pursuit = '', seed = '',
): Promise<Refill> {
  const changes: string[] = [];
  let texts = 0, photos = 0;
  const pool = ZONE_LIST.filter(z => !pursuit || pursuitOf(z.id) === pursuit);
  const photoPool = pool.length ? pool : ZONE_LIST;
  if (pursuit && !pool.length) changes.push(`no ${pursuit} photographs; the whole pool was used`);

  const stack: { n: SceneNode; depth: number }[] = [{ n: root, depth: 0 }];
  while (stack.length) {
    const { n, depth } = stack.pop()!;

    if (n.type === 'TEXT') {
      const t = n as TextNode;
      const segs = t.getStyledTextSegments(['fontName']);
      const next = segs.map(sg => rewrite(sg.characters, brief));
      if (next.some((c, i) => c !== segs[i].characters)) {
        const was = t.characters;
        // Back to front, so an edit never moves the range of the next one.
        for (let i = segs.length - 1; i >= 0; i--) {
          if (next[i] === segs[i].characters) continue;
          try { t.deleteCharacters(segs[i].start, segs[i].end); t.insertCharacters(segs[i].start, next[i]); }
          catch (e) { changes.push(`could not rewrite "${segs[i].characters.slice(0, 20)}": `
            + (e instanceof Error ? e.message : String(e))); }
        }
        texts++;
        if (changes.length < 12) changes.push(`"${was.slice(0, 28)}" → "${t.characters.slice(0, 28)}"`);
      }
    }

    const kids = 'children' in n ? (n as ChildrenMixin).children : [];
    const inner = kids.some(c => 'fills' in c && Array.isArray((c as GeometryMixin).fills)
      && ((c as GeometryMixin).fills as Paint[]).some(f => f.type === 'IMAGE'));
    if (!(depth === 0 && inner) && 'fills' in n && Array.isArray((n as GeometryMixin).fills)) {
      const fills = [...(n as GeometryMixin).fills as Paint[]];
      let touched = false;
      for (let i = 0; i < fills.length; i++) {
        const f = fills[i];
        if (f.type !== 'IMAGE' || f.visible === false) continue;
        const zone = choose(seed + n.id + photos, photoPool);
        const hash = await hashFor(zone.key);
        if (!hash) continue;
        fills[i] = { ...f, imageHash: hash } as Paint;
        touched = true; photos++;
      }
      if (touched) (n as GeometryMixin).fills = fills;
    }

    for (const c of kids) stack.push({ n: c, depth: depth + 1 });
  }
  return { changes, texts, photos };
}

const photoHashes = new Map<string, string | null>();
async function hashFor(key: string): Promise<string | null> {
  if (photoHashes.has(key)) return photoHashes.get(key)!;
  let hash: string | null = null;
  try {
    const comp = await figma.importComponentByKeyAsync(key);
    (function w(x: BaseNode) {
      if (hash) return;
      if ('fills' in x && Array.isArray((x as GeometryMixin).fills))
        for (const f of (x as GeometryMixin).fills as Paint[])
          if (f.type === 'IMAGE' && f.imageHash && f.visible !== false) { hash = f.imageHash; return; }
      if ('children' in x) (x as ChildrenMixin).children.forEach(w);
    })(comp);
  } catch { hash = null; }
  photoHashes.set(key, hash);
  return hash;
}

/** Rewrite one run of text. Only what the brief actually decides is touched;
 *  everything else is left exactly as the board had it. */
export function rewrite(s: string, brief: Brief): string {
  let out = s;

  // The offer percentage. The board's own wording and case are kept -- 'UP TO',
  // '% OFF', the spacing around it -- and only the number changes.
  if (brief.percent) out = out.replace(/\d{1,2}(\s*)%/g, `${brief.percent}$1%`);

  // The offer as money. Spend-save boards are set in dollars: 'EXTRA' over
  // '$75 OFF', with 'valid on orders of $300+' beneath. Knowing only
  // percentages, the first version rewrote nothing on them and shipped the
  // board's own numbers. Which amount is which is read from what precedes it --
  // a spend or a minimum is the threshold, anything else is the saving.
  if (brief.amounts) {
    const { threshold, saving } = brief.amounts;
    // 'valid on orders $300+' writes no 'of', and without it the threshold was
    // read as the saving and a $300 minimum came back as $75.
    out = out.replace(/(\b(?:orders?(?:\s+of)?|spend|minimum|min\.?|cart)\b[^$\d]{0,12})?\$\s*(\d{2,4})/gi,
      (_m: string, lead: string | undefined) => {
        const n = lead && threshold ? threshold : saving;
        return `${lead ?? ''}$${n}`;
      });
  }

  // How long it runs. A day count changes the board's number; a date range
  // replaces the whole run, because 'OCTOBER 20-26' is not a count of days --
  // reading the 20 out of it and writing it back turned '4 DAYS ONLY' into
  // '20 DAYS ONLY'.
  const dayCount = brief.duration.match(/^(\d+)\s+DAYS?\s+ONLY$/i);
  if (dayCount) out = out.replace(/\b\d+(\s*[- ]?\s*days?\b)/gi, `${dayCount[1]}$1`);
  else if (brief.duration && /\b\d+\s*[- ]?\s*days?\s*only\b/i.test(out))
    out = out.replace(/\b\d+\s*[- ]?\s*days?\s*only\b/i, brief.duration);

  // The code, wherever the board writes one after the word CODE -- and blanked
  // where the brief names none, because leaving it alone ships the board's own
  // code on somebody else's campaign. XXXXXX is visibly a blank to fill.
  if (brief.noCode) {
    // The campaign has no code at all, so the line goes rather than becoming a
    // blank: SC26_0065 applies its discount in cart and says so four times.
    // Trim only what the removal left behind. A blanket trim took the trailing
    // space off 'EXTRA ', which is the board's own spacing, not whitespace.
    //   The verb in front of it goes too. Stripping only 'Code CHILLY20' out
    //   of 'Extra 20% Off Select Fall Gear Use Code CHILLY20' left the banner
    //   reading '...Select Fall Gear Use', and any separator that was holding
    //   the clause on goes with it.
    const stripped = out
      .replace(/\s*[,;·|—–-]?\s*\b(?:use|with|enter|apply)?\s*\bcode\s*:?\s*[A-Za-z][A-Za-z0-9]{3,}[.!]?/gi, '')
      .replace(/\s{2,}/g, ' ');
    out = stripped === out ? out : stripped.trim();
    if (/^[\s\W]*[A-Z]{3,}\d{2}[\s\W]*$/.test(s)) out = '';
  } else {
    const code = brief.code || 'XXXXXX';
    out = out.replace(/\b(code\s*:?\s*)([A-Za-z][A-Za-z0-9]{3,})/gi,
      (_m, lead: string) => lead + code);
    if (/^[\s\W]*[A-Z]{3,}\d{2}[\s\W]*$/.test(s)) out = s.replace(/[A-Z]{3,}\d{2}/, code);
  }

  // The sale's name, only where the run IS the name rather than mentioning it.
  if (brief.name && /^[\s\W]*[\w'&\s-]*\bsale\b[\s\W]*$/i.test(s) && !/shop/i.test(s)) {
    const name = s === s.toUpperCase() ? brief.name : titleCase(brief.name);
    out = s.replace(/[\w'&\s-]*\bsale\b/i, name);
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
        const img = f as unknown as {
          imageHash: string | null; scaleMode?: string;
          imageTransform?: unknown; scalingFactor?: number; rotation?: number;
        };
        if (img.imageHash && img.imageHash.startsWith(SWAP)) continue;
        img.imageHash = SWAP + choose(seed + n.id + photos, photoPool).key;
        // The crop goes with the photograph it was computed for.
        //
        //   A board crops its own picture with a matrix measured against that
        //   picture's dimensions. Swapping the bitmap and keeping the matrix
        //   applies one photograph's crop to another of a different shape,
        //   which is what skewed and mis-framed every replaced image. The new
        //   picture is fitted to the frame instead, which is the only correct
        //   thing to do without re-measuring the crop against it.
        img.scaleMode = 'FILL';
        delete img.imageTransform;
        delete img.scalingFactor;
        delete img.rotation;
        photos++;
      }
    }
    for (const c of n.children ?? []) walk(c, depth + 1);
  })(spec, 0);

  spec.name = `${brief.name || brief.type} · ${spec.name}`;
  return { changes, texts, photos };
}
