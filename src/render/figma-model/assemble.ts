/** A brief assembled into a captured Figma frame (FigmaModel.tsx), read from the frame's own
 *  structure -- no labels written by hand, nothing specific to one template:
 *   - its sections are the frame's top-level rows: the notes, nav and footer kept; the first row with a
 *     big picture is the hero; a later row with a product name (a large heading), copy and a picture is a
 *     product; a row of words (or words on a banner photo) after the products is the closer;
 *   - a text's role is its place in its row by type size; a button is a layer named as one, or words
 *     starting "shop";
 *   - a picture is a layer's topmost image fill; same-size pictures stacked in one place (a GIF's frames)
 *     are one; pictures under 2% of the row are swatches.
 *  Words go in by role (verbatim, cut to whole sentences when far longer than the box was sized for);
 *  the hero and a banner take lifestyle photos; a product row its product's pictures (its lifestyle photo
 *  first, then its shots; whole when a packshot); what the brief has nothing for -- another brand's
 *  products, swatches, spare product rows -- is hidden, and its auto layout closes up. */
import type { Captured, FNode, Overrides } from './FigmaModel';
import type { Content } from '../../model/briefContent';
import type { FileRead } from '../../sheet/types';

type Box = { x: number; y: number; w: number; h: number };
type Text = { n: FNode; size: number; box: Box; button: boolean };
type Pic = { n: FNode; box: Box; area: number };
type Kind = 'keep' | 'hero' | 'product' | 'closer';
type Section = { n: FNode; box: Box; texts: Text[]; pics: Pic[]; kind: Kind };
export type File = { id: string; src: string; name: string; read: FileRead; catalogue?: boolean };

const boxOf = (n: FNode): Box => { const b = n.absoluteBoundingBox!; return { x: b.x, y: b.y, w: b.width, h: b.height }; };
const shown = (n: FNode) => n.visible !== false;
const hasImage = (n: FNode) => (n.fills ?? []).some(f => f.type === 'IMAGE' && f.visible !== false);

function collect(n: FNode, texts: Text[], pics: Pic[], inButton = false) {
  if (!shown(n)) return;
  // A button by its layer's name, as a word ("Email Buttons", "CTA UP") -- not "Rectangle", which spells cta.
  const button = inButton || /(^|[\s_\-/])(buttons?|cta)([\s_\-/]|$)/i.test(n.name);
  if (n.type === 'TEXT') texts.push({ n, size: n.style?.fontSize ?? 0, box: boxOf(n), button: button || /^shop\b/i.test((n.characters ?? '').trim()) });
  else if (hasImage(n) && !button) { const b = boxOf(n); pics.push({ n, box: b, area: b.w * b.h }); }
  (n.children ?? []).forEach(c => collect(c, texts, pics, button));
}

/** The frame's rows, and what each is. */
export function sectionsOf(doc: FNode): Section[] {
  const rows = (doc.children ?? []).filter(c => shown(c) && c.absoluteBoundingBox);
  let hero = false;
  const out = rows.map(n => {
    const texts: Text[] = [], pics: Pic[] = [];
    collect(n, texts, pics);
    const box = boxOf(n), area = box.w * box.h;
    const words = texts.filter(t => !t.button).sort((a, b) => b.size - a.size);
    const notes = words.some(t => /^(SL|PH|Sender Name)\s*:/i.test((t.n.characters ?? '').trim()));
    const footer = /footer/i.test(n.name) || words.some(t => /unsubscribe/i.test(t.n.characters ?? ''));
    const nav = /header|nav/i.test(n.name) && words.every(t => t.size <= 32);
    const biggest = Math.max(0, ...pics.map(p => p.area));
    let kind: Kind = 'keep';
    if (notes || footer || nav) kind = 'keep';
    else if (!hero && biggest >= 0.4 * area && words.length) { kind = 'hero'; hero = true; }
    else if (hero && biggest >= 0.08 * area && words.length >= 2 && words[0].size >= 1.2 * (words[1]?.size ?? 0)) kind = 'product';
    else if (hero && (words.length || texts.length)) kind = 'closer';
    return { n, box, texts, pics, kind };
  });
  // Only a row after the last product closes; one before it is a promo or a product's, kept as it is.
  const lastProduct = out.map(s => s.kind).lastIndexOf('product');
  return out.map((s, i) => s.kind === 'closer' && i < lastProduct ? { ...s, kind: 'keep' as Kind } : s);
}

const flat = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const wordsOf = (s = '') => new Set(flat(s).split(' ').filter(w => w.length > 1).map(w => w.length > 3 ? w.replace(/s$/, '') : w));
const overlap = (a: string, b: string) => { const x = wordsOf(a), y = wordsOf(b); let k = 0; for (const w of x) if (y.has(w)) k++; return k / Math.max(1, x.size); };
const shapeOf = (b: Box) => b.w / b.h > 1.2 ? 'landscape' : b.w / b.h < 0.85 ? 'portrait' : 'square';
const covers = (a: Box, b: Box) => { const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 && (w * h) / Math.min(a.w * a.h, b.w * b.h) >= 0.8; };
const GENERIC_BUTTON = /^(shop( now| all)?|learn more|discover|explore|see more)\.?$/i;

/** A row's picture slots, as the designer built them: a slot is a panel -- the largest filled layer a picture
 *  lies on, under 60% of the row and with no words on it -- with everything drawn on it (a cut-out, a fold, an inset frame). A picture on
 *  no panel is its own slot; pictures inside a slot already taken (its cut-out, a GIF's frames) are part of it. */
type Slot = { surface: FNode; box: Box; on: FNode[]; cut: FNode; card: boolean };
function slotsOf(row: FNode, rowBox: Box, pics: Pic[]): Slot[] {
  const all: FNode[] = [], up = new Map<FNode, FNode>();
  (function walk(n: FNode) { for (const c of n.children ?? []) { if (!shown(c) || !c.absoluteBoundingBox) continue; up.set(c, n); all.push(c); walk(c); } })(row);
  const area = (b: Box) => b.w * b.h;
  const within = (outer: Box, b: Box, by: number) => Math.max(0, Math.min(outer.x + outer.w, b.x + b.w) - Math.max(outer.x, b.x))
    * Math.max(0, Math.min(outer.y + outer.h, b.y + b.h) - Math.max(outer.y, b.y)) >= by * area(b);
  const hasText = (n: FNode): boolean => n.type === 'TEXT' || (n.children ?? []).some(hasText);
  const filled = (n: FNode) => (n.fills ?? []).some(f => f.visible !== false);
  // A layer with words on it is a card (a section's ground), not a picture's panel.
  const words = all.filter(n => n.type === 'TEXT').map(boxOf);
  const card = (b: Box) => words.some(w => within(b, w, 0.5));
  const slots: Slot[] = [];
  for (const p of [...pics].sort((a, b) => b.area - a.area)) {
    if (slots.some(sl => within(sl.box, p.box, 0.9))) continue;
    const panel = all.filter(n => filled(n) && !hasText(n) && area(boxOf(n)) > p.area * 1.05 && area(boxOf(n)) < 0.6 * area(rowBox) && within(boxOf(n), p.box, 0.95) && !card(boxOf(n)))
      .sort((a, b) => area(boxOf(b)) - area(boxOf(a)))[0];
    const surface = panel ?? p.n, box = boxOf(surface), above = new Set<FNode>();
    for (let a = up.get(surface); a; a = up.get(a)) above.add(a);
    const on = all.filter(n => n !== surface && !above.has(n) && !hasText(n) && within(box, boxOf(n), 0.9));
    slots.push({ surface, box, on, cut: panel ? p.n : surface, card: card(box) });
  }
  return slots;
}

/** The frame's logo layers: a component or vector named as a logo, or as the brand whose board it is. */
function logosOf(doc: FNode, brands: RegExp) {
  const out: FNode[] = [];
  (function walk(n: FNode, top: boolean) {
    if (!shown(n)) return;
    if (!top && /^(INSTANCE|COMPONENT|VECTOR|GROUP|FRAME|BOOLEAN_OPERATION)$/.test(n.type) && (/\blogo\b/i.test(n.name) || brands.test(n.name))
      && !/backcountry|bc[_ ]|summit/i.test(n.name)) { out.push(n); return; }
    (n.children ?? []).forEach(c => walk(c, false));
  })(doc, true);
  return out;
}

export function assembleModel(data: Captured, c: Content, files: File[]) {
  const over: Overrides = { text: {}, image: {}, hidden: {}, logo: {} }, needs: string[] = [];
  // Logos: the brief's logo file (white or black for its ground), else the brand's name as a wordmark.
  const logoFiles = files.filter(f => f.read.kind === 'logo');
  const BRANDS = /^(poc|rossignol|patagonia|picture( organic)?|cardiff|vallon|the north face|tnf|columbia|arva|hyperice|smith|oakley)\b/i;
  // The brief brand's own logo on its own board stays as drawn.
  for (const n of logosOf(data.document, BRANDS).filter(n => !c.brand || !flat(n.name).includes(flat(c.brand)))) {
    const dark = (n.fills ?? []).concat(...(n.children ?? []).map(k => k.fills ?? [])).some(f => f.type === 'SOLID' && f.color && f.color.r + f.color.g + f.color.b < 0.6);
    const f = [...logoFiles].sort((a, b) => +((b.read.tone === 'black') === dark) - +((a.read.tone === 'black') === dark))[0];
    over.logo![n.id] = f ? { src: f.src } : { wordmark: c.brand, dark };
    if (!f) needs.push(`${n.name}: no logo file in the brief -- the brand's name set as a wordmark`);
  }
  const sections = sectionsOf(data.document);
  const lifestyle = files.filter(f => f.read.kind === 'lifestyle'), used = new Set<string>();
  const pickLife = (b: Box) => {
    const rank = (f: File) => (f.read.orientation === shapeOf(b) ? 0.2 : 0) - (used.has(f.id) ? 1 : 0);
    const f = [...lifestyle].sort((x, y) => rank(y) - rank(x))[0];
    if (f) used.add(f.id); return f;
  };
  const scoreFor = (i: number) => (f: File) => {
    const p = c.products[i]; if (!p) return 0;
    const style = (p.sku ?? '').toUpperCase().split('-')[0];
    if (style.length >= 6 && `${f.name} ${f.read.product ?? ''}`.toUpperCase().includes(style)) return 3;
    return overlap(p.name, f.read.product ?? '') + overlap(p.name, f.name) * 0.5 + overlap(p.name, f.read.about ?? '') * 0.5;
  };
  /** Product i's pictures, best first: the brand's own before the store's, its lifestyle photos before its shots. */
  const picturesFor = (i: number) => {
    const score = scoreFor(i);
    const rank = (f: File) => Math.min(score(f), 1) + (f.catalogue ? 0 : 0.3) + (f.read.kind === 'lifestyle' ? 0.2 : 0);
    return files.filter(f => (f.read.kind === 'product' || f.read.kind === 'lifestyle') && score(f) > 0.3).sort((a, b) => rank(b) - rank(a));
  };
  const put = (p: Pic, f: File) => { over.image![p.n.id] = { src: f.src, fit: f.read.kind === 'lifestyle' ? 'cover' : 'contain', upright: true }; used.add(f.id); };
  const hide = (n: FNode) => { over.hidden![n.id] = true; };
  // Words into a text: the brief's, verbatim -- cut back to its opening whole sentences when it runs far longer
  // than the words the designer sized the box for (about 1.4 times).
  const say = (t: Text | undefined, v: string | undefined) => {
    if (!t || !v) return;
    const room = Math.max(24, (t.n.characters ?? '').length * 1.4);
    if (v.length > room) {
      const sentences = v.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [v];
      let fit = '';
      for (const x of sentences) { if ((fit + x).trim().length > room && fit) break; fit += x; }
      if (fit.trim() && fit.trim().length < v.length) { needs.push(`"${v.slice(0, 40)}…" cut to its first sentences to fit`); v = fit.trim(); }
    }
    over.text![t.n.id] = v;
  };
  /** A row's pictures as groups: same-size pictures stacked in one place are one (a GIF's frames). */
  const groups = (pics: Pic[]) => {
    const out: Pic[][] = [];
    for (const p of [...pics].sort((a, b) => b.area - a.area)) {
      const g = out.find(g => covers(g[0].box, p.box) && Math.abs(g[0].area - p.area) / g[0].area < 0.2);
      if (g) g.push(p); else out.push([p]);
    }
    return out;
  };
  let product = 0;
  for (const s of sections) {
    if (s.kind === 'keep') continue;
    const words = s.texts.filter(t => !t.button).sort((a, b) => b.size - a.size);
    const area = s.box.w * s.box.h;
    const swatch = (p: Pic) => p.area < 0.02 * area;
    const gs = groups(s.pics.filter(p => !swatch(p)));
    s.pics.filter(swatch).forEach(p => hide(p.n));
    if (s.kind === 'hero') {
      say(words[0], c.headline);
      // The hero's line is the brief's subheadline (its intro, an email's own paragraph, belongs under the hero).
      say([...words.slice(1)].sort((a, b) => a.box.y - b.box.y)[0], c.subheadline ?? c.intro);
      const [bg, ...rest] = gs;
      if (bg) { const f = pickLife(bg[0].box); if (f) put(bg[0], f); bg.slice(1).forEach(p => hide(p.n)); }
      // Pictures on the hero (a product, a GIF's frames): the lead product's shot in the first, the rest hidden.
      rest.forEach((g, k) => { const f = k === 0 ? picturesFor(0).find(f => f.read.kind === 'product') : undefined;
        if (f) put(g[0], f); else hide(g[0].n); g.slice(1).forEach(p => hide(p.n)); });
    } else if (s.kind === 'product') {
      const p = c.products[product];
      if (!p) { hide(s.n); product++; continue; }   // the brief has fewer products: the row goes
      say(words[0], p.name);
      say(words[1], [p.line, p.body].filter(Boolean).join(' ') || undefined);
      s.texts.filter(t => t.button && !GENERIC_BUTTON.test((t.n.characters ?? '').trim())).forEach(t => { over.text![t.n.id] = p.cta ?? 'Shop Now'; });
      // Its pictures, one treatment for the whole row (never mixed). On a card, as drawn (above). Otherwise with photos, every picture fills its whole
      // slot and what was drawn on the slot (a cut-out, a fold, an inset) goes -- no borders anywhere; with only
      // product shots, each is cut out and laid on its slot as the designer drew it. A slot left over is hidden
      // (never another brand's product).
      const mine = picturesFor(product).filter(f => !used.has(f.id));
      const slots = slotsOf(s.n, s.box, s.pics.filter(p => !swatch(p)));
      // A slot with the row's words on it is a card: the product goes in the room the words leave, as drawn.
      const cards = slots.every(sl => sl.card);
      const photos = !cards && mine.some(f => f.read.kind === 'lifestyle');
      const shotsFirst = (a: File, b: File) => +(a.read.kind === 'lifestyle') - +(b.read.kind === 'lifestyle');
      const order = cards ? [...mine].sort(shotsFirst) : [...mine].sort((a, b) => -shotsFirst(a, b));
      slots.forEach(sl => {
        const f = order.shift();
        if (!f) { hide(sl.surface); sl.on.forEach(hide); return; }
        used.add(f.id);
        if (cards) put({ n: sl.surface, box: sl.box, area: sl.box.w * sl.box.h }, f);
        else if (photos) {
          over.image![sl.surface.id] = { src: f.src, fit: f.read.kind === 'lifestyle' ? 'cover' : 'contain', upright: true };
          sl.on.forEach(hide);
        } else {
          over.image![sl.cut.id] = { src: f.src, fit: 'contain', cut: true, upright: true };
          sl.on.filter(n => n !== sl.cut && s.pics.some(p => p.n === n)).forEach(hide);
        }
      });
      if (!picturesFor(product).length) needs.push(`${p.name}: no picture among the brief's files`);
      product++;
    } else if (s.kind === 'closer') {
      const titleIsButton = /^shop\b/i.test(c.closer?.title ?? '');
      say(words[0], titleIsButton ? c.closer?.line : c.closer?.title);
      say(words[1], titleIsButton ? c.closer?.body : c.closer?.line ?? c.closer?.body);
      // Its button: the brief's, else "Shop All <brand>" where it named the template's brand.
      s.texts.filter(t => t.button && !GENERIC_BUTTON.test((t.n.characters ?? '').trim()))
        .forEach(t => { over.text![t.n.id] = c.closer?.cta ?? (titleIsButton ? c.closer?.title : undefined) ?? `Shop All ${c.brand}`; });
      // A banner photo behind it: a lifestyle photo of the brand's.
      gs.forEach(g => { const f = pickLife(g[0].box); if (f) put(g[0], f); else hide(g[0].n); g.slice(1).forEach(q => hide(q.n)); });
    }
  }
  if (product < c.products.length) needs.push(`${c.products.length - product} product(s) beyond this template's ${product} product rows`);
  return { over, needs, sections: sections.map(s => ({ name: s.n.name, kind: s.kind })) };
}
