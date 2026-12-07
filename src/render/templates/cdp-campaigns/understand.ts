/** What a CDP email section IS, read off its template's own structure (designs.ts: its slots' boxes, words and sizes;
 *  the frame's slot map) -- never off the board's words, which name another campaign's product ("Tapered Directional
 *  Twin", "Section · Up"). Rules only, nothing per template, so a template added later is read the same way:
 *   - its pictures: a backdrop (as wide as the email, most of the section's height) or not; a product shot or a photo
 *     (what each slot wants);
 *   - its words: a headline (its biggest, 60 px or more), a paragraph (room for a sentence or more), an offer (a % or a
 *     price), buttons (button fields, or a button's own words), and callouts -- three or more short labels set round the
 *     section's product picture (beside it, not over its middle), as a product's spec is;
 *   - its colour swatches (the lab's swatch strip).
 *  Its role, then a plain list of what it holds: "Product spec · SKU image, 4 callouts, button". */
import type { EmailPart } from '../../../sheet/types';
import { cdpDesign, cdpSectionOf, cdpGroupOf, isButtonField, cdpSections } from './sections';

export type SectionRole = 'nav' | 'header' | 'product-row' | 'product-grid' | 'product-spec' | 'sale-banner' | 'banner'
  | 'split-banner' | 'body-copy' | 'button' | 'footer' | 'section';
export const ROLE_NAMES: Record<SectionRole, string> = {
  nav: 'Nav', header: 'Header', 'product-row': 'Product row', 'product-grid': 'Product grid', 'product-spec': 'Product spec',
  'sale-banner': 'Sale banner', banner: 'Banner', 'split-banner': 'Split banner', 'body-copy': 'Body copy', button: 'Button',
  footer: 'Footer', section: 'Section',
};

const FRAMES = import.meta.glob('./frames/*/*.tsx', { eager: true }) as Record<string, Record<string, unknown>>;
const LAYOUTS = import.meta.glob('./frames/*/layout.json', { eager: true, import: 'default' }) as Record<string, { layers: Record<string,
  { x: number; y: number; w: number; h: number; visible: boolean; image?: boolean; paints?: { type: string }[] }> }>;
const CTA = /^(shop|explore|discover|learn|buy|get|see|view|find|join|sign up|start|browse)\b/i;

type Box = number[];
const words = (s = '') => s.trim().split(/\s+/).filter(Boolean).length;
const count = (n: number, one: string, many = `${one}s`) => n === 1 ? `${one}` : `${n} ${many}`;

export function describeSection(p: EmailPart): { role: SectionRole; name: string; holds: string[] } {
  const s = cdpSectionOf(p), d = cdpDesign(p.design);
  if (!s || !d) return { role: 'section', name: ROLE_NAMES.section, holds: [] };
  const top = s.top, bottom = s.top + s.height, width = d.size[0];
  // Its slots: those whose middle is in the section (a picture far taller than it -- a backdrop for the whole email --
  // by its top).
  const inside = (b: Box) => { const mid = b[1] + b[3] / 2; return b[3] > s.height * 1.5 ? b[1] >= top - 1 && b[1] < bottom : mid >= top && mid < bottom; };
  // Copies in one place are one thing: a GIF's frames (stacked pictures) and their words.
  const same = (a: Box, b: Box) => a.every((v, i) => Math.abs(v - b[i]) < 2);
  const slots = (d.slots ?? []).filter(sl => inside(sl.box));
  const stacks = new Map<string, number>();
  // A GIF's frames are copies of one picture: stacked in its place, or laid out in a strip off the email's edge, the
  // same size and height as the one inside it.
  const frameOf = (b: Box, of: Box) => same(b, of) || (b[0] >= width - 1 && Math.abs(b[1] - of[1]) < 2 && Math.abs(b[2] - of[2]) < 2 && Math.abs(b[3] - of[3]) < 2);
  const allPics = slots.filter(sl => sl.kind === 'picture'), seenPics = allPics.filter(sl => sl.box[0] < width - 1);
  const pics = seenPics.filter((sl, i, all) => all.findIndex(o => same(o.box, sl.box)) === i);
  for (const pc of pics) stacks.set(pc.id, allPics.filter(o => frameOf(o.box, pc.box)).length);
  const texts = slots.filter(sl => sl.kind === 'text' && (sl.words ?? '').trim())
    .filter((sl, i, all) => all.findIndex(o => same(o.box, sl.box) && o.words === sl.words) === i);
  // A button: a button field, or a short line that calls to act ("Shop Tahoe Sun Hoodie", set as a link).
  const button = (sl: typeof texts[number]) => sl.role === 'cta' || isButtonField(sl.id) || /(^|\/)button/i.test(sl.id)
    || (words(sl.words) <= 5 && CTA.test((sl.words ?? '').trim()));
  const buttons = texts.filter(button), copy = texts.filter(t => !button(t));
  const biggest = Math.max(0, ...copy.map(t => t.size ?? 0));
  const headline = copy.find(t => (t.size ?? 0) === biggest && biggest >= 60);
  // An offer: a reduction or a price ("Up to 40% off", "$129") -- not any % ("50% Cedar").
  const offer = copy.some(t => /\d+\s*%\s*off|\bup\s+to\b|\bsave\b|\$\s?\d/i.test(t.words ?? ''));
  const paragraph = copy.some(t => t !== headline && ((t.max ?? 0) >= 60 || words(t.words) >= 10));
  const big = (b: Box) => b[2] >= width * 0.9 && b[3] >= s.height * 0.6;
  const backdrop = pics.find(pc => big(pc.box));
  // A picture covering the whole section from another (the header's photo running on behind the next one).
  // (Not one under the whole email: that's the page's ground, not this section's.)
  const under = !backdrop && (d.slots ?? []).some(sl => sl.kind === 'picture' && !inside(sl.box) && sl.box[0] <= 1 && sl.box[2] >= width * 0.9
    && sl.box[1] <= top + 2 && sl.box[1] + sl.box[3] >= bottom - 2 && sl.box[3] < d.size[1] * 0.8);
  const products = pics.filter(pc => pc !== backdrop && takesOf(p, pc) === 'product');
  const photos = pics.filter(pc => pc !== backdrop && takesOf(p, pc) !== 'product');
  // Callouts: three or more short labels set round the section's biggest product picture -- near it (within a third of
  // its size of its edge), each off its middle (outside its middle 60%, across or down), as a product's spec is.
  const main = [...products].sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3])[0];
  const callouts = main ? copy.filter(t => t !== headline && words(t.words) <= 7 && (() => {
    const [x, y, w, h] = main.box, cx = t.box[0] + t.box[2] / 2, cy = t.box[1] + t.box[3] / 2;
    const near = cx >= x - w / 3 && cx <= x + w * 4 / 3 && cy >= y - h / 3 && cy <= y + h * 4 / 3;
    const middle = cx > x + w * 0.2 && cx < x + w * 0.8 && cy > y + h * 0.2 && cy < y + h * 0.8;
    return near && !middle;
  })()) : [];
  // Its colour swatches: a swatch strip (the lab's) in the section.
  const path = Object.keys(FRAMES).find(x => d.component in FRAMES[x]);
  const figma = path ? Object.entries(FRAMES[path]).find(([k]) => k.endsWith('_FIGMA'))?.[1] as Record<string, string> | undefined : undefined;
  const L = path ? LAYOUTS[path.replace(/[^/]+\.tsx$/, 'layout.json')]?.layers : undefined;
  const swatches = !!figma && !!L && Object.entries(figma).some(([k, n]) => /^swatches(-\d+)?$/.test(k) && L[n] && L[n].y >= top - 1 && L[n].y < bottom);
  // A photo the board fills a frame with (no slot of its own: the section's ground), as wide as the email.
  const ground = under || !backdrop && !!L && Object.values(L).some(l => l.visible && (l.image || l.paints?.some(x => x.type === 'IMAGE'))
    && l.y >= top - 2 && l.y + l.h <= bottom + 2 && big([l.x, l.y, l.w, l.h]));
  const gif = [...stacks.values()].some(n => n > 1);

  const first = cdpSections(p.design).findIndex(x => !['notes', 'nav'].includes(x.kind)) === p.section;
  const role: SectionRole = s.kind === 'nav' ? 'nav' : s.kind === 'footer' ? 'footer' : s.kind === 'secondary' ? 'split-banner'
    : s.kind === 'hero' || first ? 'header'
    : callouts.length >= 3 ? 'product-spec'
    : cdpGroupOf(p) === 'grid' ? 'product-grid'
    // A product row by the app's own reading (the fill fills it with a product), whatever its board shows.
    : cdpGroupOf(p) === 'row' ? 'product-row'
    : offer && pics.length ? 'sale-banner'
    : s.kind === 'cta' || (!copy.length && buttons.length && !pics.length) ? 'button'
    : !pics.length && !ground ? 'body-copy'
    : 'banner';

  const holds: string[] = [];
  if (role !== 'nav' && role !== 'footer') {
    if (backdrop) holds.push('lifestyle photo behind');
    else if (ground) holds.push(under ? 'photo behind' : 'image behind');
    if (products.length) holds.push(count(products.length, 'SKU image'));
    if (photos.length) holds.push(count(photos.length, 'lifestyle photo'));
    if (headline) holds.push('headline');
    if (offer) holds.push('offer');
    if (role === 'product-spec') holds.push(`${callouts.length} callouts`);
    else if (paragraph) holds.push('paragraph');
    if (gif) holds.push('GIF');
    if (swatches) holds.push('colour swatches');
    if (buttons.length) holds.push(count(buttons.length, 'button'));
  }
  // A button holding a button is just a Button.
  const shown = role === 'button' ? holds.filter(h => !/^\d* ?buttons?$/.test(h)) : holds;
  return { role, name: shown.length ? `${ROLE_NAMES[role]} · ${shown.join(', ')}` : ROLE_NAMES[role], holds };
}

/** A design's GIF slots (the user, 2026-12-07: GIF slots always fill themselves): a picture slot whose board has more
 *  frames of it -- pictures of its size stacked in its place, or laid out in a strip off the email's edge, hidden or not
 *  (the layer's own fill drawn again, `<id>~image`, is no frame) -- and what it takes, by what lies directly under it: a
 *  picture (a background image) -- product shots; anything else -- lifestyle photos. Buttons' textures aren't GIFs. */
export function gifSlotsOf(design: string): { slot: string; frames: number; takes: 'product' | 'lifestyle'; box: number[] }[] {
  const d = cdpDesign(design);
  const path = d && Object.keys(FRAMES).find(x => d.component in FRAMES[x]);
  if (!d || !path) return [];
  const figma = Object.entries(FRAMES[path]).find(([k]) => k.endsWith('_FIGMA'))?.[1] as Record<string, string> | undefined;
  const lay = LAYOUTS[path.replace(/[^/]+\.tsx$/, 'layout.json')];
  if (!figma || !lay) return [];
  const L = lay.layers, order = Object.keys(L), W = d.size[0];
  const img = (l: typeof L[string]) => !!(l.image || l.paints?.some(p => p.type === 'IMAGE'));
  const painted = (l: typeof L[string]) => img(l) || !!(l as { fill?: string }).fill || !!l.paints?.length;
  const near = (a: typeof L[string], b: typeof L[string]) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2 && Math.abs(a.w - b.w) < 2 && Math.abs(a.h - b.h) < 2;
  const shown = (id: string) => { for (let p: string | undefined = id; p && L[p]; p = (L[p] as { parent?: string }).parent) if (!L[p].visible) return false; return true; };
  const out: { slot: string; frames: number; takes: 'product' | 'lifestyle'; box: number[] }[] = [];
  for (const [slot, n] of Object.entries(figma)) {
    const l = L[n];
    if (!l || !/(^|\/)(photo|background)(-\d+)?(\/|$)/.test(slot) || /button/i.test(slot) || !img(l) || !shown(n) || l.x >= W - 1) continue;
    // (A layer's own fill drawn again -- `<id>~image` -- is the same picture, whichever of the two is the slot.)
    const frames = order.filter(id => id !== n && !id.startsWith(`${n}~`) && !n.startsWith(`${id}~`) && img(L[id])
      && (near(L[id], l) || (L[id].x >= W - 1 && Math.abs(L[id].y - l.y) < 2 && Math.abs(L[id].w - l.w) < 2 && Math.abs(L[id].h - l.h) < 2)));
    if (!frames.length) continue;
    // Two slots stacked as each other's frames are one GIF: the top one's (later in the stacking order).
    const slotted = new Set(Object.values(figma));
    if (frames.some(f => slotted.has(f) && near(L[f], l) && order.indexOf(f) > order.indexOf(n))) continue;
    const i = order.indexOf(n), covers = (o: typeof L[string]) => o.x <= l.x + 2 && o.y <= l.y + 2 && o.x + o.w >= l.x + l.w - 2 && o.y + o.h >= l.y + l.h - 2;
    const under = order.slice(0, i).reverse().find(id => !id.startsWith(`${n}~`) && shown(id) && painted(L[id]) && covers(L[id]) && !frames.includes(id) && !near(L[id], l));
    out.push({ slot, frames: frames.length + 1, takes: under && img(L[under]) ? 'product' : 'lifestyle', box: [l.x, l.y, l.w, l.h] });
  }
  return out;
}

/** What a picture slot takes: a backdrop -- as wide as the email, behind most of its section -- a lifestyle photo
 *  (a product shot is never a section's ground: the slot maps called some of them product); a GIF slot what lies under
 *  it says (gifSlotsOf); any other what the template's slot map says. */
export function takesOf(p: EmailPart, slot: { id: string; wants?: string; box: number[] }): 'product' | 'lifestyle' | 'any' {
  const s = cdpSectionOf(p), d = cdpDesign(p.design);
  if (s && d && slot.box[2] >= d.size[0] * 0.9 && slot.box[3] >= s.height * 0.6) return 'lifestyle';
  const gif = gifSlotsOf(p.design).find(g => g.slot === slot.id);
  if (gif) return gif.takes;
  return slot.wants === 'product' ? 'product' : slot.wants === 'lifestyle' ? 'lifestyle' : 'any';
}

export type TextRole = 'headline' | 'eyebrow' | 'line' | 'paragraph' | 'offer' | 'callout' | 'button';
/** Each text slot of a section and what it is, read off the template as describeSection reads the section: a button
 *  (a button field, or a short line that calls to act), a callout (a spec's labels round its product), an offer (a
 *  reduction or a price), the headline (its biggest line), an eyebrow (a short line set above the headline, smaller),
 *  a paragraph (room for a sentence or more), else a line. Copies of a line (a GIF's frames, stacked) share its role. */
export function textRolesOf(p: EmailPart): { field: string; role: TextRole; chars: string }[] {
  const s = cdpSectionOf(p), d = cdpDesign(p.design);
  if (!s || !d) return [];
  const box = new Map((d.slots ?? []).filter(sl => sl.kind === 'text').map(sl => [sl.id, sl]));
  const all = (s.texts ?? []).filter(t => t.chars.trim());
  const what = describeSection(p);
  const isButton = (t: typeof all[number]) => t.role === 'cta' || isButtonField(t.field) || /(^|\/)button/i.test(t.field)
    || (words(t.chars) <= 5 && CTA.test(t.chars.trim()));
  // (In a spec, its labels round the product are its callouts first: four labels of one size had the first taken for the
  // headline, and the product's name set among its features.)
  const products0 = (d.slots ?? []).filter(sl => sl.kind === 'picture' && takesOf(p, sl) === 'product'
    && sl.box[1] + sl.box[3] / 2 >= s.top && sl.box[1] + sl.box[3] / 2 < s.top + s.height).sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3]);
  const round = (t: typeof all[number], main?: typeof products0[number]) => {
    const b = box.get(t.field)?.box; if (!main || !b || words(t.chars) > 7) return false;
    const [x, y, w, h] = main.box, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
    return cx >= x - w / 3 && cx <= x + w * 4 / 3 && cy >= y - h / 3 && cy <= y + h * 4 / 3
      && !(cx > x + w * 0.2 && cx < x + w * 0.8 && cy > y + h * 0.2 && cy < y + h * 0.8);
  };
  const specMain = what.role === 'product-spec' ? products0[0] : undefined;
  const copy = all.filter(t => !isButton(t) && !round(t, specMain));
  const biggest = Math.max(0, ...copy.map(t => t.size ?? 0));
  const head = copy.find(t => (t.size ?? 0) === biggest);
  const headBox = head && box.get(head.field)?.box;
  // A spec's callouts, as describeSection counts them: short labels round its product picture.
  const products = (d.slots ?? []).filter(sl => sl.kind === 'picture' && takesOf(p, sl) === 'product'
    && sl.box[1] + sl.box[3] / 2 >= s.top && sl.box[1] + sl.box[3] / 2 < s.top + s.height).sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3]);
  const main = what.role === 'product-spec' ? products[0] : undefined;
  const callout = (t: typeof all[number]) => {
    const b = box.get(t.field)?.box; if (!main || !b || (t === head && !round(t, specMain)) || words(t.chars) > 7) return false;
    const [x, y, w, h] = main.box, cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
    return cx >= x - w / 3 && cx <= x + w * 4 / 3 && cy >= y - h / 3 && cy <= y + h * 4 / 3
      && !(cx > x + w * 0.2 && cx < x + w * 0.8 && cy > y + h * 0.2 && cy < y + h * 0.8);
  };
  return all.map(t => {
    const b = box.get(t.field)?.box;
    const role: TextRole = isButton(t) ? 'button' : callout(t) ? 'callout'
      : /\d+\s*%\s*off|\bup\s+to\b|\bsave\b|\$\s?\d/i.test(t.chars) ? 'offer'
      : head && t.chars === head.chars ? 'headline'
      : headBox && b && b[1] + b[3] <= headBox[1] + 5 && words(t.chars) <= 5 ? 'eyebrow'
      : (box.get(t.field)?.max ?? 0) >= 60 || words(t.chars) >= 10 ? 'paragraph' : 'line';
    return { field: t.field, role, chars: t.chars };
  });
}

/** A board's own words that belong to no campaign -- the house's labels -- may stay where the brief has nothing for
 *  them; anything else a board says (another brand's product, its offer, its line) never does. */
export const houseWords = (s: string) => /^(shop( now| all)?|new arrivals?|more new arrivals|just in|all[- ]new( from)?|new( arrival)?|featured|top picks|gearhead top picks|shop the collection|learn more|explore|discover more|see more|sale|men'?s|women'?s|kids)[.!]?$/i
  .test(s.replace(/[\u2028\n]+/g, ' ').replace(/\s+/g, ' ').trim());
