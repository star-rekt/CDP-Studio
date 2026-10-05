import dissections from './dissections.json';
import { directionOf } from '../design/direction';
import boardList from './recreate-boards.json';

/** Rebuilding a dissected board from its own record.
 *
 *  Not a generation path and not grounded: there is no brief, no variation and
 *  no nearest-neighbour here. Every number comes from the asset being rebuilt.
 *  Its only purpose is to answer, by eye, whether the plugin can put back what
 *  it measured -- which has to be true before any question about what may vary
 *  is worth asking.
 *
 *  What a dissection carries is geometry and colour, not characters, so the
 *  copy is recovered from the campaign's own direction block, which states the
 *  offer as set. A board whose direction does not state it is rebuilt with the
 *  offer visibly marked as unrecorded rather than invented.
 */
/** The eight reference boards, from data the UI also reads. One list, so the
 *  panel cannot offer a board the rebuild does not know. */
export const RECREATE_BOARDS = (boardList as {
  RECREATE_BOARDS: { campaignType: string; fileKey: string; campaign: string }[];
}).RECREATE_BOARDS;

/** The formats a brief asks to be built. A board also holds its own working
 *  material -- copy specifications, the cover sheet, screenshots of the live
 *  site -- and rebuilding those proves nothing about the renderer. */
const DELIVERABLE = new Set([
  'hero-desktop', 'paid-social-1x1', 'paid-social-4x5', 'paid-social-9x16',
  'cplp-tile', 'gt', 'cb', 'email-hero', 'text-banner', 'text-banner-mobile',
]);

type Rect = [number, number, number, number];
export type RecreateAsset = {
  index: number;
  type: string;
  nodeId: string;
  size: [number, number];
  ground: { role: string; fill?: string | null } | null;
  elements: unknown[];
  copy: { rect: Rect; align: string; tone: string; register: string;
          offerLines: number; capHeight: number; rotation?: number } | null;
  accent: { hue?: string; roles?: string[] } | null;
  signature: boolean;
  /** The offer as the campaign sets it, from its direction block. Null when
   *  the campaign does not state it, which the frame then shows. */
  offerText: string | null;
  /** Everything the rebuild cannot know from the record. */
  missing: string[];
};
export type RecreateBoard = {
  campaign: string; fileKey: string; campaignType: string;
  typeColour: string | null; accentHue: string | null;
  totalAssets: number;
  assets: RecreateAsset[];
  skipped: { type: string; count: number; why: string }[];
};

type Asset = {
  type: string; nodeId: string; size: [number, number];
  ground?: { role: string; fill?: string | null } | null;
  elements?: unknown[];
  copy?: RecreateAsset['copy'];
  accent?: { hue?: string; roles?: string[] } | null;
  signature?: boolean;
};
const corpus = dissections as unknown as
  { campaign: string; fileKey: string; type: string; direction?: Record<string, unknown>; assets: Asset[] }[];

/** The offer as the campaign's direction states it, with the dissection's own
 *  " / " line separator turned into real line breaks. */
function offerTextOf(fileKey: string): string | null {
  const c = corpus.find(x => x.fileKey === fileKey);
  const of = (c?.direction?.offerForm ?? {}) as Record<string, unknown>;
  // Several campaigns write offerForm as a sentence rather than an object.
  if (typeof of !== 'object' || of === null) return null;
  const display = (of.display ?? {}) as Record<string, unknown>;
  const text = typeof display.text === 'string' ? display.text : null;
  return text ? text.split(/\s*\/\s*/).join('\n') : null;
}

/** Everything of one board worth rebuilding, in corpus order. */
export function recreateBoard(fileKey: string): RecreateBoard | null {
  const c = corpus.find(x => x.fileKey === fileKey);
  if (!c) return null;
  const direction = directionOf(fileKey);
  const offerText = offerTextOf(fileKey);

  const skippedBy = new Map<string, { count: number; why: string }>();
  const note = (type: string, why: string) => {
    const e = skippedBy.get(type) ?? { count: 0, why };
    e.count++; skippedBy.set(type, e);
  };

  const assets: RecreateAsset[] = [];
  for (const a of c.assets) {
    if (!DELIVERABLE.has(a.type)) { note(a.type, 'not a requested deliverable'); continue; }
    const els = a.elements ?? [];
    if (!els.length && !a.ground) {
      note(a.type, 'the dissection records neither a ground nor any element, so there is nothing to put back');
      continue;
    }
    const missing: string[] = [];
    if (!a.copy) missing.push('no copy block was measured on this asset');
    else if (!offerText) missing.push('the campaign does not state its offer text');
    if (!a.size || a.size[0] < 2 || a.size[1] < 2) { note(a.type, 'no usable frame size'); continue; }
    assets.push({
      index: assets.length, type: a.type, nodeId: a.nodeId, size: a.size,
      ground: a.ground ?? null, elements: els, copy: a.copy ?? null,
      accent: a.accent ?? null, signature: !!a.signature,
      offerText, missing,
    });
  }
  return {
    campaign: c.campaign, fileKey, campaignType: c.type,
    typeColour: direction ? direction.typeColour : null,
    accentHue: direction ? direction.accent.hue : null,
    totalAssets: c.assets.length,
    assets,
    skipped: [...skippedBy].map(([type, e]) => ({ type, count: e.count, why: e.why })),
  };
}

/** All eight study boards, for the recreation run. */
export const recreateAll = (): RecreateBoard[] =>
  RECREATE_BOARDS.map(b => recreateBoard(b.fileKey)).filter((b): b is RecreateBoard => !!b);
