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
  const products = pics.filter(pc => pc !== backdrop && pc.wants === 'product');
  const photos = pics.filter(pc => pc !== backdrop && pc.wants !== 'product');
  // Callouts: three or more short labels set round the section's biggest product picture -- near it (within a third of
  // its size of its edge), each off its middle (outside its middle 60%, across or down), as a product's spec is.
  const main = [...products].sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3])[0] ?? (backdrop?.wants === 'product' ? backdrop : undefined);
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
    if (backdrop) holds.push(`${backdrop.wants === 'product' ? 'SKU image' : 'lifestyle photo'} behind`);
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
