/** A brief assembled into a captured Figma frame (FigmaModel.tsx), read from the frame's own
 *  structure -- no labels written by hand, nothing specific to one template:
 *   - its sections are the frame's top-level rows;
 *   - a section with a big image and a headline is the hero (the first) or a product (with a name and
 *     copy over its image); a section of words after the products is the closer; the notes, the nav
 *     and the footer are kept as they are;
 *   - a text's role is its place in its section by type size; a button is a layer named as one, or
 *     words starting "shop";
 *   - a picture is the topmost image fill of a layer (one under an opaque fill is never seen).
 *  Words go in by role, the hero takes a lifestyle photo, each product its own shot (whole, in the
 *  room under its copy), a product section the brief has no product for is hidden (and closes up). */
import type { Captured, FNode, Overrides } from './FigmaModel';
import type { Content } from '../../model/briefContent';
import type { FileRead } from '../../sheet/types';

type Box = { x: number; y: number; w: number; h: number };
type Text = { n: FNode; size: number; box: Box; button: boolean };
type Pic = { n: FNode; box: Box; area: number };
type Section = { n: FNode; box: Box; texts: Text[]; pics: Pic[]; kind: 'keep' | 'hero' | 'product' | 'closer' };
export type File = { id: string; src: string; name: string; read: FileRead; catalogue?: boolean };

const boxOf = (n: FNode): Box => { const b = n.absoluteBoundingBox!; return { x: b.x, y: b.y, w: b.width, h: b.height }; };
const shown = (n: FNode) => n.visible !== false;
const hasImage = (n: FNode) => (n.fills ?? []).some(f => f.type === 'IMAGE' && f.visible !== false);

function collect(n: FNode, texts: Text[], pics: Pic[], inButton = false) {
  if (!shown(n)) return;
  const button = inButton || /button|cta/i.test(n.name);
  if (n.type === 'TEXT') texts.push({ n, size: n.style?.fontSize ?? 0, box: boxOf(n), button: button || /^shop\b/i.test(n.characters ?? '') });
  else if (hasImage(n) && !button) { const b = boxOf(n); pics.push({ n, box: b, area: b.w * b.h }); }
  (n.children ?? []).forEach(c => collect(c, texts, pics, button));
}

/** The frame's sections, and what each is. */
export function sectionsOf(doc: FNode): Section[] {
  const rows = (doc.children ?? []).filter(c => shown(c) && c.absoluteBoundingBox);
  let heroFound = false;
  return rows.map(n => {
    const texts: Text[] = [], pics: Pic[] = [];
    collect(n, texts, pics);
    const box = boxOf(n), big = pics.find(p => p.area >= 0.4 * box.w * box.h);
    const words = texts.filter(t => !t.button);
    const notes = words.some(t => /^(SL|PH|Sender Name)\s*:/i.test(t.n.characters ?? ''));
    const footer = /footer/i.test(n.name) || words.some(t => /unsubscribe/i.test(t.n.characters ?? ''));
    let kind: Section['kind'] = 'keep';
    if (notes || footer || !words.length) kind = 'keep';
    else if (big && !heroFound) { kind = 'hero'; heroFound = true; }
    else if (big && words.length >= 2) kind = 'product';
    else if (heroFound && !big) kind = 'closer';
    return { n, box, texts, pics, kind };
  });
}

const flat = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const wordsOf = (s = '') => new Set(flat(s).split(' ').filter(w => w.length > 1).map(w => w.length > 3 ? w.replace(/s$/, '') : w));
const overlap = (a: string, b: string) => { const x = wordsOf(a), y = wordsOf(b); let k = 0; for (const w of x) if (y.has(w)) k++; return k / Math.max(1, x.size); };
const shapeOf = (b: Box) => b.w / b.h > 1.2 ? 'landscape' : b.w / b.h < 0.85 ? 'portrait' : 'square';

export function assembleModel(data: Captured, c: Content, files: File[]) {
  const over: Overrides = { text: {}, image: {}, hidden: {} }, needs: string[] = [];
  const sections = sectionsOf(data.document);
  const lifestyle = files.filter(f => f.read.kind === 'lifestyle'), used = new Set<string>();
  const pickLife = (b: Box) => {
    const f = [...lifestyle].sort((x, y) => +(y.read.orientation === shapeOf(b)) - +(x.read.orientation === shapeOf(b))).find(f => !used.has(f.id)) ?? lifestyle[0];
    if (f) used.add(f.id); return f;
  };
  const shotFor = (i: number, b: Box) => {
    const p = c.products[i]; if (!p) return undefined;
    const style = (p.sku ?? '').toUpperCase().split('-')[0];
    const score = (f: File) => style.length >= 6 && `${f.name} ${f.read.product ?? ''}`.toUpperCase().includes(style) ? 3
      : overlap(p.name, f.read.product ?? '') + overlap(p.name, f.name) * 0.5 + overlap(p.name, f.read.about ?? '') * 0.5;
    // The brand's own shots (its zip) before the store's catalogue packshots; then a shape that fits.
    const rank = (f: File) => Math.min(score(f), 1) + (f.catalogue ? 0 : 0.5) + (f.read.orientation === shapeOf(b) ? 0.2 : 0);
    return files.filter(f => f.read.kind === 'product' && score(f) > 0.3).sort((x, y) => rank(y) - rank(x))[0];
  };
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
  let product = 0;
  for (const s of sections) {
    const words = s.texts.filter(t => !t.button).sort((a, b) => b.size - a.size);
    const big = [...s.pics].sort((a, b) => b.area - a.area)[0];
    if (s.kind === 'hero') {
      say(words[0], c.headline);
      // Its other words, in reading order: the brief's intro, else its subheadline.
      const rest = words.slice(1).sort((a, b) => a.box.y - b.box.y);
      say(rest[0], c.intro ?? c.subheadline);
      if (big) { const f = pickLife(big.box); if (f) over.image![big.n.id] = { src: f.src, fit: 'cover' }; }
    } else if (s.kind === 'product') {
      const p = c.products[product];
      if (!p) { over.hidden![s.n.id] = true; product++; continue; }   // the brief has fewer products: the section goes
      say(words[0], p.name);
      say(words[1], [p.line, p.body].filter(Boolean).join(' ') || undefined);
      if (big) {
        // Whole, in the room under its copy and above its button (as the board lays its product out).
        const copyBottom = Math.max(...words.map(t => t.box.y + t.box.h), big.box.y);
        const btn = s.texts.filter(t => t.button).map(t => t.box.y).filter(y => y > copyBottom);
        const top = (copyBottom - big.box.y + 16) / big.box.h, bottom = ((btn.length ? Math.min(...btn) : big.box.y + big.box.h) - big.box.y - 16) / big.box.h;
        const f = shotFor(product, big.box);
        if (f) over.image![big.n.id] = { src: f.src, fit: 'contain', band: [Math.max(0, top), Math.min(1, Math.max(top + 0.2, bottom))] };
        else needs.push(`${p.name}: no product shot among the brief's files`);
      }
      product++;
    } else if (s.kind === 'closer' && c.closer) {
      // A closer whose title is a "Shop all…" is its button's words; its line is then the banner.
      const titleIsButton = /^shop\b/i.test(c.closer.title ?? '');
      say(words[0], titleIsButton ? c.closer.line : c.closer.title);
      say(words[1], titleIsButton ? c.closer.body : c.closer.line ?? c.closer.body);
    }
  }
  if (product < c.products.length) needs.push(`${c.products.length - product} product(s) beyond this template's ${product} sections`);
  return { over, needs, sections: sections.map(s => ({ name: s.n.name, kind: s.kind })) };
}
