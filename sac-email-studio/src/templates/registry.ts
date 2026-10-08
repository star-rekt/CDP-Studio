/** The two reference boards the studio builds from, and the measured geometry
 *  of every asset type each one carries.
 *
 *  Chosen on coverage, measured rather than asserted: SC26_0060 carries 15 of
 *  the 16 formats that have geometry and SC26_0047 carries 13, and between
 *  them they cover all 16 with nothing left over. SC26_0060 is the only board
 *  in the whole corpus carrying hero-mobile -- all 24 of them -- and it is
 *  also the only source of gt and cb among the wide boards; SC26_0047 is what
 *  supplies text-banner-mobile.
 *
 *  A board measures the same format many times over (SC26_0060 has 19
 *  email-heroes at 13 different heights). One has to stand for the format, so
 *  the canonical pick is the modal SIZE first -- the shape the board uses most
 *  -- and within that the richest measurement, the one that actually recorded
 *  a copy rect and the most elements. Picking by recency or by first-seen gave
 *  one-off experiments as the template.
 */
import REFS from '../data/references.json';

export type Rect = [number, number, number, number];

export type Element = { role: string; rect: Rect; radius?: number };

export type FormatSpec = {
  format: string;
  size: [number, number];
  /** How many of this format the board measured, and at how many sizes. */
  measured: { assets: number; sizes: number };
  ground: { role: string; fill?: string };
  accent?: { hue: string; roles: string[] };
  copy?: {
    rect: Rect; align: string; tone: string; toneHex?: string;
    register: string; capHeight?: number; offerLines?: number;
  };
  elements: Element[];
  phases: string[];
};

export type Template = {
  id: string;
  campaign: string;
  type: string;
  fileKey: string;
  formats: FormatSpec[];
  /** Why this board is in the set at all. */
  why: string;
};

type RawAsset = {
  format: string; size: [number, number]; phases?: string[];
  ground?: { role: string; fill?: string };
  accent?: { hue: string; roles: string[] };
  copy?: Record<string, unknown>;
  elements?: Element[];
};
type RawBoard = { campaign: string; fileKey: string; type: string; assets: RawAsset[] };

const BOARDS = (REFS as unknown as { boards: RawBoard[] }).boards;

/** Rects measured against a cropped artboard run outside 0..1 -- the badging
 *  mocks reach -0.689 and a width of 2.374. Those are measurement artefacts,
 *  not layouts, and rendering them as-is puts copy off the frame. */
const sane = (r: Rect | undefined): r is Rect =>
  !!r && r.length === 4 && r.every(n => Number.isFinite(n))
  && r[0] >= -0.05 && r[1] >= -0.05 && r[2] > 0 && r[2] <= 1.1 && r[3] > 0 && r[3] <= 1.1;

function canonical(assets: RawAsset[]): FormatSpec {
  // The shape this board uses most often for this format.
  const bySize = new Map<string, RawAsset[]>();
  for (const a of assets) {
    const k = `${Math.round(a.size[0])}x${Math.round(a.size[1])}`;
    (bySize.get(k) ?? bySize.set(k, []).get(k)!).push(a);
  }
  const modal = [...bySize.values()].sort((x, y) => y.length - x.length)[0];

  // Within it, the richest measurement -- but a DISPLAY register outranks
  // everything, because the register decides whether the offer is set as a
  // headline or as a paragraph. SC26_0060's richest hero-desktop happens to be
  // a 'sentence' one, and taking it rendered 'EXTRA 20% OFF' as 32px body copy
  // on a 920px hero.
  const score = (a: RawAsset) =>
    (a.copy?.register === 'display' ? 100 : 0)
    + (a.copy ? 2 : 0) + (a.elements?.length ?? 0);
  const pick = [...modal].sort((x, y) => score(y) - score(x))[0];

  const c = pick.copy as undefined | Record<string, unknown>;
  const rect = c?.rect as Rect | undefined;

  return {
    format: pick.format,
    size: [Math.round(pick.size[0]), Math.round(pick.size[1])],
    measured: { assets: assets.length, sizes: bySize.size },
    ground: pick.ground ?? { role: 'texture', fill: '#FFFFFF' },
    accent: pick.accent,
    copy: c && sane(rect) ? {
      rect: rect!,
      align: String(c.align ?? 'left'),
      tone: String(c.tone ?? 'ink'),
      toneHex: c.toneHex as string | undefined,
      register: String(c.register ?? 'display'),
      // capHeight is a fraction of FRAME height -- but on a good share of the
      // corpus it was recorded as the copy BLOCK's height instead, where it
      // comes back exactly equal to rect[3]. cplp-tile reads 0.519 for both,
      // which as a cap height would be 356px of type in a 480px tile. Where
      // the two agree it is not a cap height and is not trusted.
      capHeight: typeof c.capHeight === 'number' && c.capHeight > 0 && c.capHeight <= 1
        && !(rect && Math.abs(c.capHeight - rect[3]) < 0.01)
        ? c.capHeight : undefined,
      offerLines: c.offerLines as number | undefined,
    } : undefined,
    elements: (pick.elements ?? []).filter(e => sane(e.rect)),
    // Boards write the same phase as 'Launch' and 'launch'; title-case every
    // word so 'ends today' and 'Ends Today' are one phase, not two.
    phases: [...new Set(assets.flatMap(a => a.phases ?? []).map(p =>
      p.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())))],
  };
}

function build(campaign: string, why: string): Template {
  const b = BOARDS.find(x => x.campaign.startsWith(campaign));
  if (!b) throw new Error(`no reference board for ${campaign}`);
  const byFormat = new Map<string, RawAsset[]>();
  for (const a of b.assets)
    (byFormat.get(a.format) ?? byFormat.set(a.format, []).get(a.format)!).push(a);
  return {
    id: campaign.toLowerCase(),
    campaign: b.campaign, type: b.type, fileKey: b.fileKey, why,
    formats: [...byFormat.values()].map(canonical)
      .sort((x, y) => x.format.localeCompare(y.format)),
  };
}

export const TEMPLATES: Template[] = [
  build('SC26_0060', 'the widest board in the corpus: 15 of the 16 measured formats, and '
    + 'the only one carrying hero-mobile at all'),
  build('SC26_0047', 'carries 13 formats including text-banner-mobile, which SC26_0060 '
    + 'does not, so the pair covers all 16'),
];

export const templateById = (id: string) =>
  TEMPLATES.find(t => t.id === id || t.campaign.startsWith(id));

/** Every format either template can serve, and which of them serves it. */
export function coverage() {
  const all = new Set(BOARDS.flatMap(b => b.assets.map(a => a.format)));
  return [...all].sort().map(format => ({
    format,
    servedBy: TEMPLATES.filter(t => t.formats.some(f => f.format === format)).map(t => t.id),
  }));
}
