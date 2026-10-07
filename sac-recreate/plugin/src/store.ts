/** Which published component serves a given campaign, format and phase.
 *
 *  The boards are LINKED, not copied. A published component is imported by key
 *  from any file, so a brief places the artwork itself rather than a rebuild of
 *  it -- forty characters per asset instead of the five megabytes one captured
 *  board came to.
 *
 *  This used to keep captures in figma.clientStorage as well, so a board
 *  scanned in its own file could be reproduced elsewhere. Linking made that
 *  unnecessary: there is nothing to scan, nothing to store and nothing to go
 *  stale, so the storage half and the panel that drove it are gone.
 */
import REFS from './references.json';
import LINKS from './links.json';

export type Link = { campaign: string; type: string; fileKey: string;
                     assets: { format: string; key: string; phase?: string }[] };

/** Boards the plugin links to rather than copies.
 *
 *  A published component can be imported by key into any file -- that is how
 *  the gallery photographs already reach a rebuild. So a reference board does
 *  not have to be shipped inside the plugin or captured into its storage: its
 *  deliverable frames are published once, and the plugin pulls them in when it
 *  runs. A full capture of one board is 5MB, which is why holding copies does
 *  not work; a key is 40 characters. */
export const LINKED: Link[] = (LINKS as { boards: Link[] }).boards;

/** The linked board to take a format from.
 *
 *  The matched board first; failing that, another board OF THE SAME CAMPAIGN
 *  TYPE. Never another type. Falling back across types is what turned a
 *  spend-save brief into six frames of SC26_0060 Bump carrying its own
 *  CHILLY20 code: a bump and a spend-save are different designs, not the same
 *  design with different words, so a missing format is better absent than
 *  borrowed from the wrong campaign. */
/** Whether any linked board carries a format at all, regardless of type. */
export const carriedBy = (format: string) =>
  LINKED.filter(b => b.assets.some(a => a.format === format))
    .map(b => `${b.campaign.split(' ')[0]} (${b.type})`);

/** Every component that could serve this format, best first.
 *
 *  A single answer is one publish gap away from losing the asset: three keys
 *  existed in the library, were listed here, and could not be imported because
 *  they had not been published, and each one cost its format outright. With a
 *  list the run tries the next one. */
export const linksFor = (campaign: string, type: string, format: string, phase = 'Launch') => {
  const match = (b: Link) => b.assets.filter(a => a.format === format && (a.phase ?? 'Launch') === phase);
  const out: { board: Link; asset: Link['assets'][number]; sameType: boolean }[] = [];
  const push = (b: Link, sameType: boolean) => {
    for (const a of match(b)) if (!out.some(o => o.asset.key === a.key)) out.push({ board: b, asset: a, sameType });
  };
  const own = LINKED.find(b => b.campaign === campaign);
  if (own) push(own, true);
  for (const b of LINKED) if (b.type === type) push(b, true);
  for (const b of LINKED) push(b, false);
  return out;
};

export const linkFor = (campaign: string, type: string, format: string, phase = 'Launch'):
  { board: Link; asset: { format: string; key: string; phase?: string };
    sameType: boolean; samePhase?: boolean } | null => {
  const pick = (b: Link) => b.assets.find(a => a.format === format && (a.phase ?? 'Launch') === phase);
  const own = LINKED.find(b => b.campaign === campaign);
  const here = own && pick(own);
  if (here) return { board: own!, asset: here, sameType: true };
  for (const b of LINKED) {
    if (b.type !== type) continue;
    const a = pick(b);
    if (a) return { board: b, asset: a, sameType: true };
  }
  // Coverage comes first. A board of another campaign type is a worse
  // starting point than one of the right type -- a bump hero and a spend-save
  // hero are different compositions -- but it is a far better one than nothing
  // at all, and the frame says plainly where it came from. Order: this
  // campaign, then this campaign type, then anything that has the format.
  for (const b of LINKED) {
    const a = pick(b);
    if (a) return { board: b, asset: a, sameType: false };
  }
  return null;
};

/** Formats a brief asked for that nothing in the library can serve, with where
 *  the frame exists on the reference boards so it can be added. */
export const unservable = (formats: string[]) => formats
  .filter(f => !LINKED.some(b => b.assets.some(a => a.format === f)))
  .map(f => {
    const has = (REFS as unknown as { boards: { campaign: string; assets: { format: string }[] }[] })
      .boards.filter(b => b.assets.some(a => a.format === f)).map(b => b.campaign.split(' ')[0]);
    return { format: f, onBoards: has };
  });

/** The phases a format can actually be placed in, for this campaign type.
 *
 *  Only phases a board publishes a distinct component for. Falling back to the
 *  Launch cut made every phase resolve, so a brief naming three phases placed
 *  every format three times -- the same badging mock, the same email hero,
 *  three times over, with nothing to tell them apart but a label. A format with
 *  no 'Ends Today' cut is placed once, which is the truth about that board. */
export const phasesFor = (campaign: string, type: string, format: string, want: string[]) =>
  want.filter(ph => linkFor(campaign, type, format, ph));

/** Every size the reference boards record, so a captured frame can be told
 *  what format it is by its dimensions rather than by its name -- SC26_0021
 *  names none of its 122 text nodes and its frames are called 'image'. */
const SIZES: { format: string; w: number; h: number }[] = (() => {
  const seen = new Set<string>(); const out: { format: string; w: number; h: number }[] = [];
  for (const b of (REFS as unknown as { boards: { assets: { format: string; size: [number, number] }[] }[] }).boards)
    for (const a of b.assets) {
      if (!a.size || a.size.length !== 2) continue;
      const k = `${a.format}|${a.size[0]}x${a.size[1]}`;
      if (seen.has(k)) continue;
      seen.add(k); out.push({ format: a.format, w: a.size[0], h: a.size[1] });
    }
  return out;
})();

/** What format a frame of this size is, if the references know one. */
export function formatOf(w: number, h: number): string | null {
  let best: { format: string; off: number } | null = null;
  for (const s of SIZES) {
    const off = Math.abs(s.w - w) / Math.max(s.w, 1) + Math.abs(s.h - h) / Math.max(s.h, 1);
    if (off < 0.02 && (!best || off < best.off)) best = { format: s.format, off };
  }
  return best ? best.format : null;
}
