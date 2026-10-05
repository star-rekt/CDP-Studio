import devices from './signature-devices.json';
import axesData from './variable-axes.json';
import { findAsset, type AssetMatch } from './dissection';

/** The design variables a reference supplies, as one vector.
 *
 *  Named ReferenceVariables to stay distinct from board-measure.ts's
 *  ReferenceVariables, which is the live-scraped GEOMETRY of a board read through
 *  the REST API. That one says where each element is; this one says what the
 *  design decisions were, in ratios that transfer to another frame.
 *
 *  Everything here is either a RATIO or a value from a closed vocabulary, so it
 *  transfers to a frame of a different size and an offer of a different length.
 *  A dissection stores the same information spread across ground, elements,
 *  copy, accent, signature and the campaign's direction; nothing read it as a
 *  whole, so the renderer could replay a board but could not construct a
 *  near-neighbour of it.
 */
export type ReferenceVariables = {
  // --- provenance ------------------------------------------------------
  campaign: string;
  campaignType: string;
  assetType: string;
  matchedBy: AssetMatch['matchedBy'];

  // --- the copy block, as fractions of the frame -----------------------
  copyX: number; copyY: number; copyW: number; copyH: number;
  align: 'left' | 'centre' | 'right';
  /** Cap height of the offer as a fraction of FRAME height. The single
   *  loudest difference between a generated board and a published one. */
  capHeight: number;
  offerLines: number;
  register: string;
  tone: string;
  copyRotation: number;

  // --- imagery ---------------------------------------------------------
  /** Fraction of the frame covered by imagery, as a union rather than a sum:
   *  a collage overlaps itself by design, so summing rectangles reports more
   *  than 100% and hides the holes. */
  imageryCoverage: number;
  photoCount: number;
  /** true when one photograph covers the frame and the others sit on it. */
  bleed: boolean;
  /** Corner radius of the largest photograph as a fraction of its own short
   *  side. Stored absolute in the dissection, which is why a measured radius
   *  did not survive a change of frame size. */
  photoRadiusK: number;

  // --- surfaces and colour ---------------------------------------------
  groundRole: string;
  groundFill: string | null;
  accentHue: string | null;
  accentRoles: string[];

  // --- the signature device, as an identity rather than a flag ---------
  device: string;
  deviceRenders: string;
  deviceNeeds: string | null;
  /** The reference's own imagery rects, as fractions of the frame, in paint
   *  order. A count alone cannot place anything. */
  photoRects: Array<[number, number, number, number]>;

  /** Width of the widest accent-field element, as a fraction of the frame.
   *  Distinguishes a band crossing a photograph from a field that IS the ground. */
  accentFieldWidest: number;

  /** Whether THIS asset carries the device, per the dissection. */
  deviceOnThisAsset: boolean;

  /** The composition this reference uses. Resolved ONCE from the reference's
   *  own measurement and carried, because photoCount is a free axis and a
   *  variant that moved it to 3 was flipping its own archetype to collage --
   *  the thing variantsDoNotChangeArchetype exists to forbid. */
  archetype: string;

  // --- phases ----------------------------------------------------------
  phases: number;
};

type Rect = [number, number, number, number];
type Elem = { role: string; rect: Rect; radius?: number | null };

const DEVICES = (devices as {
  devices: { kind: string; match: string[]; renders: string; needs?: string }[];
  fallback: string;
}).devices;
const FALLBACK = (devices as { fallback: string }).fallback;

/** Name the device from the interpreted description. Reading the sentence is
 *  the point: the geometry fields say the device is orange and rounded at 14px
 *  and never say it is a band. */
export function deviceKind(describedAs: string | null | undefined):
  { kind: string; renders: string; needs: string | null } {
  const text = (describedAs ?? '').toLowerCase();
  for (const d of DEVICES)
    if (d.match.some(m => text.includes(m)))
      return { kind: d.kind, renders: d.renders, needs: d.needs ?? null };
  return { kind: FALLBACK, renders: 'none', needs: null };
}

const IMAGE_ROLES = new Set(['photo-bleed', 'photo-tile']);

/** Union coverage of a set of fractional rects on a raster. */
function coverage(rects: Rect[], grid = 48): number {
  if (!rects.length) return 0;
  let filled = 0;
  for (let y = 0; y < grid; y++) for (let x = 0; x < grid; x++) {
    const px = (x + 0.5) / grid, py = (y + 0.5) / grid;
    if (rects.some(r => px >= r[0] && px <= r[0] + r[2] && py >= r[1] && py <= r[1] + r[3])) filled++;
  }
  return filled / (grid * grid);
}

/** The variables a reference supplies for one requested format. */
export function variablesFor(fileKey: string, w: number, h: number): ReferenceVariables | null {
  const v = measure(fileKey, w, h);
  if (!v) return null;
  v.archetype = resolveArchetype(v);
  return v;
}

function measure(fileKey: string, w: number, h: number): ReferenceVariables | null {
  const m = findAsset(fileKey, w, h);
  if (!m) return null;
  return variablesOfAsset(m, w, h);
}

/** The same measurement, for an asset a caller already holds.
 *
 *  findAsset answers with ONE asset per format -- the one the renderer will
 *  use -- which is right for a build and wrong for anything that needs to see
 *  what a campaign published across all of them. The composition generator
 *  needs every asset of a format, so the measurement is exposed here rather
 *  than reimplemented beside it. A second measurement that could drift from
 *  this one is the mistake this codebase has made most often. */
export function variablesOfAsset(m: AssetMatch, w: number, h: number): ReferenceVariables {
  const v = measureFrom(m, w, h);
  v.archetype = resolveArchetype(v);
  return v;
}

function measureFrom(m: AssetMatch, w: number, h: number): ReferenceVariables {
  const a = m.asset as unknown as {
    type: string; size: [number, number]; phases?: unknown[];
    ground?: { role: string; fill?: string | null } | null;
    elements?: Elem[]; signature?: unknown;
    copy?: { rect: Rect; align?: string; tone?: string; toneHex?: string | null;
             register?: string; offerLines?: number; capHeight?: number; rotation?: number } | null;
    accent?: { hue?: string; roles?: string[] } | null;
  };
  const dir = m.direction as unknown as { signatureDevice?: { describedAs?: string } | null };

  const els = a.elements ?? [];
  const photos = els.filter(e => IMAGE_ROLES.has(e.role));
  const ground = a.ground ?? null;
  const groundIsImage = !!ground && IMAGE_ROLES.has(ground.role);
  // A ground that is itself a photograph counts as imagery covering the frame.
  const imageryRects: Rect[] = [...photos.map(p => p.rect),
    ...(groundIsImage ? [[0, 0, 1, 1] as Rect] : [])];

  // Radius as a fraction of the element's OWN short side, in real pixels.
  const biggest = photos.slice().sort((x, y) => y.rect[2] * y.rect[3] - x.rect[2] * x.rect[3])[0];
  const shortSide = biggest ? Math.min(biggest.rect[2] * w, biggest.rect[3] * h) : 0;
  const radiusK = biggest && typeof biggest.radius === 'number' && shortSide > 0
    ? Math.round((biggest.radius / shortSide) * 1000) / 1000 : 0;

  const c = a.copy ?? null;
  const dev = deviceKind(dir.signatureDevice?.describedAs);
  const alignRaw = (c?.align ?? 'left').toLowerCase();

  return {
    campaign: m.campaign, campaignType: m.campaignType, assetType: a.type, matchedBy: m.matchedBy,
    copyX: c ? c.rect[0] : 0, copyY: c ? c.rect[1] : 0,
    copyW: c ? c.rect[2] : 0, copyH: c ? c.rect[3] : 0,
    align: (alignRaw === 'centre' || alignRaw === 'center') ? 'centre'
      : alignRaw === 'right' ? 'right' : 'left',
    capHeight: c?.capHeight ?? 0,
    offerLines: c?.offerLines ?? 1,
    register: c?.register ?? 'display',
    tone: c?.tone ?? 'ink',
    copyRotation: c?.rotation ?? 0,
    imageryCoverage: Math.round(coverage(imageryRects) * 1000) / 1000,
    photoCount: photos.length + (groundIsImage ? 1 : 0),
    bleed: groundIsImage,
    photoRadiusK: radiusK,
    photoRects: photos.map(p => p.rect),
    groundRole: ground?.role ?? 'none',
    groundFill: ground?.fill ?? null,
    // Falls back to the colour the OFFER is set in. Three spend-save boards
    // carry their accent in the type rather than in a field -- the panel behind
    // the copy is #333333, which is not saturated -- so keying the accent on a
    // coloured field alone reported no accent at all for them.
    accentHue: a.accent?.hue ?? (c && c.toneHex ? c.toneHex : null),
    accentRoles: a.accent?.roles ?? [],
    device: dev.kind, deviceRenders: dev.renders, deviceNeeds: dev.needs,
    accentFieldWidest: Math.max(0, ...els.filter(e => e.role === 'accent-field').map(e => e.rect[2]), 0),
    deviceOnThisAsset: !!a.signature,
    phases: Array.isArray(a.phases) ? a.phases.length : 0,
    archetype: '',  // filled below, once the vector is complete
  };
}

const AXES = axesData as {
  archetypeFromVariables: { fallback: string };
};

/** The composition the reference actually uses, from its own measured variables.
 *
 *  This replaces a seeded cycle. With no LIVE board measured — every build
 *  without a Figma token — the old code fell through to alt[i % alt.length] and
 *  built a collage and a band for a reference that is one full-bleed
 *  photograph, so the reference's numbers arrived inside a composition it does
 *  not have. The rules and their reasons are declared in variable-axes.json. */
export function archetypeOf(v: ReferenceVariables): string {
  // The carried value wins: it was resolved from the reference's own
  // measurement before any axis was moved.
  if (v.archetype) return v.archetype;
  return resolveArchetype(v);
}

function resolveArchetype(v: ReferenceVariables): string {
  const wideAccent = v.accentFieldWidest >= 0.6;
  if (v.photoCount >= 3) return "collage";
  if (v.groundRole === "texture") return "flat-field-grain-type";
  if (v.groundRole === "accent-field") return "saturated-field";
  if (v.bleed && wideAccent) return "band";
  if (v.bleed) return "full-bleed-subject-opposite";
  if (v.photoCount === 2) return "paper-overlap";
  return AXES.archetypeFromVariables.fallback;
}
