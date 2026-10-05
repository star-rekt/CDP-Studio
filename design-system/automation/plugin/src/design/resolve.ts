import { findAsset, RELATED } from '../campaign/dissection';
import { variablesOfAsset } from '../campaign/variables';
import { directionOf, capHeightFor, type Direction } from './direction';
import library from './compositions.json';

/** How a format gets built, and where every part of it came from.
 *
 *  A reference board holds a hero and three social sizes and little else. The
 *  reproduction test measured it: of thirteen formats a bump brief asks for,
 *  SC26_0038 carries four. The other nine fell through to a seeded table with
 *  no relationship to the campaign, while the build reported itself grounded.
 *
 *  So a format resolves in three tiers, and says which one answered it:
 *
 *    reference        the board itself carries this format. Exact, and the
 *                     reproduction test shows it matches at 0.0%.
 *    direction-borrow the board does not. The LAYOUT is borrowed from a
 *                     composition another campaign of the same promotion type
 *                     published, and everything that makes it look like THIS
 *                     campaign -- type colour, accent and its budget, offer
 *                     scale, CTA treatment, signature device -- comes from this
 *                     campaign's own direction.
 *    design-system    the format has a published component built for it, so it
 *                     is instantiated rather than drawn. The direction still
 *                     supplies its colour.
 *
 *  Nothing is invented at any tier, and the tier is recorded on the frame.
 */
export type Tier = 'reference' | 'direction-borrow' | 'design-system';

type Rect = [number, number, number, number];
type Composition = {
  id: string; campaignType: string; format: string; aspect: number; rank: number;
  source: { campaign: string; fileKey: string; nodeId: string; usedTimes: number };
  explains: string; archetype: string;
  modules: {
    ground: { role: string; fill: string | null };
    imagery: { count: number; bleed: boolean; coverage: number; radiusK: number; rects: Rect[] };
    lockup: { rect: Rect; align: string; capHeight: number; register: string; offerLines: number; tone: string; rotation: number };
    device: { kind: string; renders: string; onThisAsset: boolean };
    accent: { hue: string | null; roles: string[] };
  };
};
const COMPOSITIONS = (library as unknown as { compositions: Composition[] }).compositions;

/** Formats the published library builds itself.
 *
 *  Declared, not inferred: a component is the right answer only where it was
 *  designed for that placement, and a near-enough match is how a CPLP tile
 *  ends up rendered as a badge. A format absent here has no component and is
 *  drawn from its composition.
 */
const COMPONENT_FOR: Record<string, { key: string; roles: string[]; why: string }> = {
  'gt': { key: 'Site/GT', roles: ['copy'],
    why: 'The global text banner is a published component with one copy role; its proportions are fixed by the site, not by a campaign.' },
  'cb': { key: 'Site/CB', roles: ['copy'],
    why: 'The campaign banner is a published component with one copy role.' },
  'cplp-tile': { key: 'Category/Compact', roles: ['title', 'offer', 'image'],
    why: 'Category tiles are published per pursuit; Compact is the one that takes any category name.' },
  'text-link': { key: 'SC/v1/Channel/Text Link', roles: [],
    why: 'An affiliate text link is a single published component.' },
  'plp-badging-mock': { key: 'SC/v1/Badge', roles: [],
    why: 'No board in the corpus carries a usable badge measurement — every one measures a block nearly twice the frame wide — so the published badge is the only sound source.' },
  'pdp-badging-mock': { key: 'SC/v1/Badge', roles: [],
    why: 'As PLP badging: no usable measurement anywhere in the corpus.' },
};

export type Resolved = {
  tier: Tier;
  format: string;
  size: [number, number];
  /** One line a designer can read off the frame. */
  explains: string;
  /** Set on the design-system tier: instantiate this rather than drawing. */
  component: { key: string; roles: string[] } | null;
  /** The geometry to draw, as fractions of the frame. Null on the
   *  design-system tier, where the component carries its own. */
  layout: {
    copy: Rect; align: string; capHeight: number; offerLines: number;
    photos: Rect[]; photoRadiusK: number; bleed: boolean;
    groundRole: string; groundFill: string | null;
  } | null;
  /** Always from the reference campaign's own direction, at every tier. */
  /** True when the borrowed layout is of a different shape and its fractions
   *  must be reflowed rather than replayed. */
  reflow: boolean;
  look: {
    typeColour: string | null;
    accentHue: string | null; accentRoles: string[]; accentBudget: number | null;
    device: string | null; ctaTreatment: string | null;
  };
  /** What was borrowed and from where, and anything the campaign does not state. */
  notes: string[];
};

/** Whether a composition's shape is close enough to the frame to be replayed
 *  into it. Its rectangles are fractions, so a page-tall capture replayed into
 *  a hero puts everything in the top eighth. */
const SHAPE_FACTOR = 1.35;
const fits = (aspect: number, w: number, h: number) => {
  const want = w / h;
  return Math.max(want / aspect, aspect / want) <= SHAPE_FACTOR;
};

/** The best composition of a format for a promotion type: the one its campaign
 *  used most, among those whose shape suits this frame. */
export function borrowComposition(campaignType: string, format: string, w: number, h: number):
  { composition: Composition; via: string; reflow: boolean } | null {
  const best = (f: string) => {
    const of = COMPOSITIONS.filter(c => c.campaignType === campaignType && c.format === f);
    // Shape first: a composition whose aspect suits this frame, then the most
    // used one regardless, because a borrow of the wrong shape is worse than a
    // borrow of the wrong rank.
    return of.filter(c => fits(c.aspect, w, h)).sort((a, b) => a.rank - b.rank)[0] ?? null;
  };
  const own = best(format);
  if (own) return { composition: own, via: format, reflow: false };
  // No campaign of this type published a usable one. Fall to the formats the
  // matcher already declares may stand in for this one -- hero-mobile takes a
  // hero-desktop, a social ratio takes another social ratio -- rather than
  // inventing a second table of substitutions.
  for (const related of RELATED[format] ?? []) {
    const alt = best(related);
    if (alt) return { composition: alt, via: related, reflow: false };
  }
  // Nothing of a suitable shape. A composition's rectangles are fractions, so
  // replaying a 1440x920 hero into a 375x680 one verbatim gives a wide split
  // layout squeezed into a column. Returning nothing leaves a real deliverable
  // unbuilt, so the nearest composition is returned with the reflow demanded
  // rather than assumed -- the renderer already reflows across aspect, and the
  // frame records that it had to.
  const anyOf = (f: string) => COMPOSITIONS
    .filter(c => c.campaignType === campaignType && c.format === f)
    .sort((a, b) => a.rank - b.rank)[0] ?? null;
  for (const f of [format, ...(RELATED[format] ?? [])]) {
    const alt = anyOf(f);
    if (alt) return { composition: alt, via: f, reflow: true };
  }
  return null;
}

const lookFrom = (d: Direction | null): Resolved['look'] => ({
  typeColour: d ? d.typeColour : null,
  accentHue: d ? d.accent.hue : null,
  accentRoles: d ? d.accent.roles : [],
  accentBudget: d ? d.accent.budget : null,
  device: d ? d.device.describedAs : null,
  ctaTreatment: d ? d.ctaTreatment : null,
});

/** Resolve one format against one reference campaign. */
export function resolveFormat(
  fileKey: string, campaignType: string, format: string, w: number, h: number,
): Resolved {
  const direction = directionOf(fileKey);
  const look = lookFrom(direction);
  const notes: string[] = [];
  if (direction && direction.unknown.length)
    notes.push(`${direction.campaign} does not state its ${direction.unknown.join(', ')}.`);

  // Tier 1 -- the board carries this format.
  const match = findAsset(fileKey, w, h);
  if (match && match.matchedBy === 'type' && match.asset.copy) {
    const v = variablesOfAsset(match, w, h);
    if (v.register === 'display' && v.capHeight > 0 && v.capHeight <= 1) return {
      tier: 'reference', format, size: [w, h], reflow: false,
      explains: `${match.campaign} · its own ${match.asset.type}`,
      component: null,
      layout: {
        copy: [v.copyX, v.copyY, v.copyW, v.copyH], align: v.align,
        capHeight: v.capHeight, offerLines: v.offerLines,
        photos: v.photoRects, photoRadiusK: v.photoRadiusK, bleed: v.bleed,
        groundRole: v.groundRole, groundFill: v.groundFill,
      },
      look, notes,
    };
    notes.push(`${match.campaign} carries a ${match.asset.type} at this size, but its measured copy is `
      + `${v.register} type at cap height ${v.capHeight} — body copy rather than the offer lockup, so it is not used.`);
  }

  // Tier 3 -- a published component exists for this placement. Checked before
  // the borrow because a component designed for the placement beats another
  // campaign's geometry for it.
  const component = COMPONENT_FOR[format];
  if (component) {
    notes.push(component.why);
    return {
      tier: 'design-system', format, size: [w, h], reflow: false,
      explains: `${component.key} from the published library, in ${direction ? direction.campaign + '’s' : 'the brief’s'} colours`,
      component: { key: component.key, roles: component.roles },
      layout: null, look, notes,
    };
  }

  // Tier 2 -- borrow the layout, keep this campaign's look.
  const found = borrowComposition(campaignType, format, w, h);
  if (!found) {
    notes.push(`No ${campaignType} campaign in the corpus published a usable ${format}, and the `
      + 'library has no component for it. This format cannot be grounded.');
    return { tier: 'direction-borrow', format, size: [w, h], reflow: false,
      explains: `nothing grounds a ${format}`, component: null, layout: null, look, notes };
  }
  const { composition: borrowed, via, reflow } = found;
  const m = borrowed.modules;
  // The campaign's own offer scale wins over the borrowed one wherever it
  // states one for this format: offer scale is the loudest thing on the board
  // and it belongs to the campaign, not to the layout it was borrowed from.
  const ownCap = direction ? capHeightFor(direction, format) : null;
  if (ownCap !== null && Math.abs(ownCap - m.lockup.capHeight) > 0.005)
    notes.push(`Offer set at ${ownCap} of frame height, which is ${direction!.campaign}'s own scale for `
      + `a ${format}, not the borrowed composition's ${m.lockup.capHeight}.`);
  notes.push(`Layout borrowed from ${borrowed.explains}. `
    + `${direction ? direction.campaign : 'The brief'} publishes no ${format}.`
    + (via === format ? '' : ` No ${campaignType} campaign publishes a usable ${format} either, so its `
      + `declared stand-in, ${via}, was used.`));
  if (reflow) notes.push(`The borrowed ${via} is ${borrowed.size[0]}x${borrowed.size[1]} and this frame is `
    + `${w}x${h}; its rectangles are fractions, so they must be REFLOWED to this shape rather than `
    + 'replayed. Check this one by eye.');

  return {
    tier: 'direction-borrow', format, size: [w, h], reflow,
    explains: `${direction ? direction.campaign : campaignType} direction · layout from ${borrowed.source.campaign} ${via} #${borrowed.rank}`,
    component: null,
    layout: {
      copy: m.lockup.rect, align: m.lockup.align,
      capHeight: ownCap ?? m.lockup.capHeight, offerLines: m.lockup.offerLines,
      photos: m.imagery.rects, photoRadiusK: m.imagery.radiusK, bleed: m.imagery.bleed,
      groundRole: m.ground.role, groundFill: m.ground.fill,
    },
    look, notes,
  };
}
