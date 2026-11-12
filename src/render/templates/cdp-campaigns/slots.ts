/** What the campaign planner chooses from (server/planner.ts): for every CDP format, its designs
 *  or layouts, each with its slots -- what each picture slot wants (a lifestyle photo, a product,
 *  a logo, a texture), each text slot's board words and room. The lab's frames carry theirs
 *  (integrate.mjs writes `slots` into designs.ts); the coded designs declare theirs here, with the
 *  ids their components draw. Slot ids are under the asset's id. */
import { DESIGNS, type DesignSlot } from './designs';
import { SOCIAL_FORMATS, SOCIAL_LAYOUTS } from './socialLayouts';
import { CDP_SECONDARY } from './sections';

export type Wants = NonNullable<DesignSlot['wants']>;
export type PlanSlot = { id: string; kind: 'picture' | 'logo' | 'text'; wants?: Wants; role?: string; words?: string; max?: number;
  /** An email's section the slot is in ("hero", "products: Soul 102"). */
  section?: string;
  /** Its box in the design (x, y, w, h), where the lab knows it. */
  box?: number[] };
export type PlanOption = { id: string; name: string; about: string; slots: PlanSlot[] };

const pic = (id: string, wants: Wants): PlanSlot => ({ id, kind: 'picture', wants });
const logo: PlanSlot = { id: 'brand/0', kind: 'logo', wants: 'logo' };
const txt = (id: string, role: string, max: number): PlanSlot => ({ id, kind: 'text', role, max });
const copy = [txt('headline', 'headline', 40), txt('line', 'line', 120), txt('cta', 'cta', 24)];

/** The coded designs' slots (Social.tsx, HpCard.tsx, Cplp.tsx, Banners.tsx). */
const SOCIAL: Record<string, PlanOption> = {
  'layout-1': { id: 'layout-1', name: SOCIAL_LAYOUTS[0].name, about: 'A full-bleed lifestyle photo; logo at top; headline and line low; a link sticker or button.',
    slots: [pic('background/photo', 'lifestyle'), logo, ...copy] },
  'layout-2': { id: 'layout-2', name: SOCIAL_LAYOUTS[1].name, about: 'A framed photo almost filling the frame over a background photo (the margin round it); headline and line over the photo low.',
    slots: [pic('background/photo', 'lifestyle'), pic('frame/photo', 'lifestyle'), logo, ...copy] },
  'layout-3': { id: 'layout-3', name: SOCIAL_LAYOUTS[2].name, about: 'A full-bleed lifestyle photo with a big headline at the top.',
    slots: [pic('background/photo', 'lifestyle'), logo, ...copy] },
  'layout-4': { id: 'layout-4', name: SOCIAL_LAYOUTS[3].name, about: 'A product (cut out) on a light ground; headline and line at the top in dark type. For a product shot.',
    slots: [pic('ground/photo', 'texture'), pic('product/photo', 'product'), logo, ...copy] },
  'layout-5': { id: 'layout-5', name: SOCIAL_LAYOUTS[4].name, about: 'A product (cut out) on a torn-paper panel over a lifestyle photo; headline at the top.',
    slots: [pic('background/photo', 'lifestyle'), pic('panel/photo', 'texture'), pic('product/photo', 'product'), logo, ...copy] },
};
const CODED: Record<string, PlanOption[]> = {
  'hp-card': [{ id: 'base', name: 'HP card (2x1)', about: 'A full-bleed lifestyle photo; logo, headline, line and button on the left over a shade.',
    slots: [pic('background/photo', 'lifestyle'), logo, ...copy] }],
  'brand-billboard': [{ id: 'base', name: 'Brand Billboard (CPLP hero, 3x1)', about: "The brand page's hero: a full-width lifestyle photo, the brand's wordmark centred (a white logo), an optional short line under it (leave it empty for none).",
    slots: [pic('background/photo', 'lifestyle'), logo, txt('line', 'line', 60)] }],
  // The brand page's modules (Cplp.tsx): one content; a callout's desktop and mobile share it.
  'cplp-callout': ['image-right', 'image-left'].map(id => ({ id, name: `Callout (Card Hero), ${id.replace('-', ' ')}`,
    about: `A Card Hero: a light copy panel (eyebrow, headline, line, one or two buttons) beside a lifestyle or product photo on the ${id === 'image-left' ? 'left' : 'right'}. "Callout Full-width Left" is image-left.`,
    slots: [pic('image/photo', 'any'), txt('eyebrow', 'eyebrow', 24), txt('headline', 'headline', 36), txt('line', 'line', 110), txt('cta', 'cta', 22), txt('cta-2', 'cta', 22)] })),
  'cplp-callout-mobile': [{ id: 'image-top', name: 'Callout (Card Hero), mobile', about: "The callout on mobile: the photo over the copy panel. Shares its words and photo with the desktop callout of the same number -- plan it the same.",
    slots: [pic('image/photo', 'any'), txt('eyebrow', 'eyebrow', 20), txt('headline', 'headline', 30), txt('line', 'line', 90), txt('cta', 'cta', 18), txt('cta-2', 'cta', 18)] }],
  'cplp-card': [
    { id: 'text', name: 'Category card on Sandstone', about: "A 3x1 category card: the category's name (e.g. a viz nav category: \"Women's Skis\") in big type on Sandstone.", slots: [txt('label', 'label', 24)] },
    { id: 'photo', name: 'Category card on a photo', about: 'A 3x1 category card: the category name over a lifestyle photo.', slots: [pic('background/photo', 'lifestyle'), txt('label', 'label', 24)] }],
  'text-banner': [{ id: 'base', name: 'Text banner', about: 'A light strip: one line and an underlined link.', slots: [txt('headline', 'headline', 60), txt('cta', 'cta', 20)] }],
  'text-banner-mobile': [{ id: 'base', name: 'Text banner (mobile)', about: 'A light strip: one short line and a link.', slots: [txt('headline', 'headline', 28), txt('cta', 'cta', 14)] }],
  'gt': [{ id: 'base', name: 'GT banner', about: 'The logo, a headline and a link on one row.', slots: [logo, txt('headline', 'headline', 40), txt('cta', 'cta', 20)] }],
};

/** A lab slot as the planner sees it: a thin strip or the box behind a block of copy is decoration. */
function asPlanned(s: DesignSlot, frameW: number, sections?: { kind: string; label?: string; top: number; height: number; texts?: { chars: string; role: string; size?: number }[] }[]): PlanSlot | null {
  const [, y, w, h] = s.box;
  if (s.kind === 'picture' && (Math.max(w / h, h / w) > 6 || /text-container/.test(s.id))) return null;
  const at = sections?.find(x => y + h / 2 >= x.top && y + h / 2 < x.top + x.height);
  // A section is named by its biggest words ("Soul 102"), so a picture can be matched to the copy beside it.
  const big = at?.texts?.filter(t => t.role === 'text').sort((a, b) => (b.size ?? 0) - (a.size ?? 0))[0]?.chars.replace(/\s+/g, ' ').slice(0, 40);
  const section = at ? `${at.kind}${at.label || big ? `: ${at.label ?? big}` : ''}` : undefined;
  if (at?.kind === 'notes' || at?.kind === 'nav' || at?.kind === 'footer') return null;
  // Room: the board's text box is tight round its own words, so a line is measured across the
  // width it can take (most of the frame), and body copy (under 60 px) gets a line more.
  const lines = Math.max(1, Math.round(h / ((s.size ?? 16) * 1.2))) + (s.role !== 'cta' && (s.size ?? 0) < 60 ? 1 : 0);
  const room = s.role === 'cta' ? (s.max ?? 12) : Math.max(s.max ?? 0, Math.round((frameW * 0.84) / ((s.size ?? 16) * 0.5)) * lines);
  return s.kind === 'text' ? { id: s.id, kind: 'text', role: s.role, words: s.words, max: room, section, box: s.box }
    : { id: s.id, kind: s.kind, wants: s.wants, section, box: s.box };
}

/** Every option for a format, as the planner is shown it. */
export function planOptions(format: string): PlanOption[] {
  const all = labOptions(format);
  // The PLP card's picture is a lifestyle photo (people using the product), not a product packshot (the user, 2026-11-12).
  if (/^plp-card-/.test(format)) for (const o of all) {
    o.about += ' Its picture is a lifestyle photo -- people using the product -- not a product packshot.';
    o.slots = o.slots.map(s => s.kind === 'picture' ? { ...s, wants: 'lifestyle' } : s);
  }
  // A design mirrored: the image on the other side (Cdp.tsx FLIPS).
  const side = format === 'plp-card-desktop' ? ['image left', 'image right'] : format === 'lp-desktop' ? ['header image right', 'header image left'] : null;
  return side ? all.flatMap(o => [{ ...o, name: `${o.name} · ${side[0]}` }, { ...o, id: `${o.id}~flip`, name: `${o.name} · ${side[1]}` }]) : all;
}

function labOptions(format: string): PlanOption[] {
  if (SOCIAL_FORMATS.has(format)) return Object.values(SOCIAL);
  if (CODED[format]) return CODED[format];
  // The LP desktop is design 2 (design 1 is a placeholder, not offered to the planner).
  const lab = format === 'secondary-email' ? CDP_SECONDARY
    : DESIGNS.filter(d => d.format === format && !(format === 'lp-desktop' && d.id === 'design-1'));
  return lab.map(d => ({ id: d.id, name: d.name,
    about: d.sections ? `An email: ${d.sections.filter(s => !['notes', 'nav', 'footer'].includes(s.kind)).map(s => s.kind + (s.label ? ` (${s.label})` : '')).join(', ')}.` : `${d.name}, ${d.size.join(' x ')}.`,
    // A board page's whole text (an LP's 190 lines of site chrome) is no use to a planner: its pictures only.
    slots: (d.slots ?? []).map(s => asPlanned(s, d.size[0], d.sections)).filter((s): s is PlanSlot => !!s && !(format.startsWith('lp-') && s.kind === 'text')) }));
}

/** An asset's option by id (its variant), else the format's first. */
export const planOptionOf = (format: string, design?: string) => {
  const all = planOptions(format);
  return all.find(o => o.id === design) ?? all[0];
};
