/** A campaign's render plan (Sheet.renderPlan): asked of Claude (server/planner.ts), checked here
 *  before anyone sees it, then drawn at render time (edit/feed.ts).
 *
 *  The check never "fixes" quietly: a picture of the wrong kind, a slot that doesn't exist, words
 *  that aren't in the brief -- each is dropped from the plan and said in its warnings, so the Plan
 *  screen shows what Claude got wrong. Words must come from the brief (or be the design's own, or
 *  "Shop Now" / "Shop All" / "Shop <brand>"): the vendor rejects invented copy. */
import type { FileRead, RenderPlan, Sheet } from './types';
import type { UserMedia } from '../model/userMedia';
import { planOptions, planOptionOf, type PlanSlot } from '../render/templates/cdp-campaigns/slots';
import { cplpRoot, cplpModule, PAID_SIZES, paidRoot } from '../render/templates/cdp-campaigns/cplpIds';

export type RawPlan = { assets?: Record<string, { design?: string; pictures?: Record<string, string>; texts?: Record<string, string>; why?: string }>;
  warnings?: string[]; questions?: string[] };

/** Words compared as a reader would: entities, quotes, dashes and spacing evened out. */
export const plain = (s: string) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ')
  .toLowerCase().trim().replace(/[.!]+$/, '');

/** Whether words came from the brief, or are the design's own, or the house's stock buttons. */
export function fromBrief(words: string, brief: string, slot?: PlanSlot, brand?: string) {
  const w = plain(words);
  if (!w) return true;
  if (plain(brief).includes(w)) return true;
  if (slot?.words && plain(slot.words) === w) return true;
  return ['shop now', 'shop all', ...(brand ? [`shop ${plain(brand)}`, `shop all ${plain(brand)}`] : [])].includes(w);
}

/** What a picture slot can take, by what the file is. */
export const fits = (wants: PlanSlot['wants'], kind: FileRead['kind']) =>
  wants === 'logo' ? kind === 'logo'
    : wants === 'product' ? kind === 'product'
    : wants === 'texture' ? kind === 'texture' || kind === 'lifestyle'
    : wants === 'lifestyle' ? kind === 'lifestyle' || kind === 'product'
    : kind !== 'logo';

/** Claude's plan, checked against the sheet, the designs' slots and the brief's files. */
export function checkPlan(raw: RawPlan, sheet: Sheet, files: Record<string, FileRead>, brand?: string): RenderPlan {
  const warnings = [...(raw.warnings ?? [])], assets: RenderPlan['assets'] = {};
  // The paid set's 4x5 and 9x16 take the 1x1's plan (one ad in three sizes).
  const setOf = (a: Sheet['assets'][number]) => PAID_SIZES.has(a.format) && a.format !== 'paid-social-1x1'
    ? sheet.assets.find(x => x.format === 'paid-social-1x1' && paidRoot(x.id) === paidRoot(a.id)) : undefined;
  for (const a of sheet.assets) {
    const said = raw.assets?.[setOf(a)?.id ?? a.id];
    if (!said) { warnings.push(`${a.label} (${a.format}): not planned`); continue; }
    const options = planOptions(a.format);
    const option = options.find(o => o.id === said.design) ?? planOptionOf(a.format, a.variant);
    if (said.design && option?.id !== said.design) warnings.push(`${a.label}: no design "${said.design}" for ${a.format}; kept ${option?.id}`);
    const slots = new Map((option?.slots ?? []).map(s => [s.id, s]));
    const pictures: Record<string, string> = {}, texts: Record<string, string> = {};
    for (const [slot, file] of Object.entries(said.pictures ?? {})) {
      const s = slots.get(slot), f = files[file];
      if (!s || s.kind === 'text') { warnings.push(`${a.label}: no picture slot "${slot}"`); continue; }
      if (!f) { warnings.push(`${a.label}: "${file}" isn't one of the brief's files`); continue; }
      if (f.kind === 'finished' || f.kind === 'reference') { warnings.push(`${a.label}: ${slot} was given finished creative or a reference (${f.about ?? file}); left as the design's`); continue; }
      if (!fits(s.wants, f.kind)) { warnings.push(`${a.label}: ${slot} wants ${s.wants}, was given ${f.kind} (${f.about ?? file}); left as the design's`); continue; }
      if (s.wants === 'lifestyle' && f.kind === 'product') warnings.push(`${a.label}: ${slot} is a lifestyle slot given a product shot`);
      pictures[slot] = file;
    }
    for (const [slot, words] of Object.entries(said.texts ?? {})) {
      const s = slots.get(slot);
      if (!s || s.kind !== 'text') { warnings.push(`${a.label}: no text slot "${slot}"`); continue; }
      if (!fromBrief(words, sheet.brief.text, s, brand)) { warnings.push(`${a.label}: "${words}" isn't in the brief; ${slot} keeps the design's words`); continue; }
      if (s.max && words.length > s.max) warnings.push(`${a.label}: ${slot} has ${words.length} characters, room for about ${s.max}`);
      texts[slot] = words;
    }
    // A product shot stands in the slot's clear band: below the words laid over the slot's top half,
    // above a button over its lower half (the board's own photo had room for them; a product hasn't).
    const clear: Record<string, [number, number]> = {};
    for (const [slot, file] of Object.entries(pictures)) {
      const b = slots.get(slot)?.box;
      if (files[file]?.kind !== 'product' || !b) continue;
      const [x, y, w, h] = b, mid = y + h / 2;
      const over = [...slots.values()].filter(s => s.kind === 'text' && s.box && s.box[1] >= y && s.box[1] < y + h
        && Math.min(s.box[0] + s.box[2], x + w) - Math.max(s.box[0], x) > s.box[2] * 0.25);
      const top = Math.max(y, ...over.filter(s => s.box![1] + s.box![3] / 2 < mid).map(s => s.box![1] + s.box![3] + 16));
      const bottom = Math.min(y + h, ...over.filter(s => s.box![1] + s.box![3] / 2 >= mid).map(s => s.box![1] - 16));
      if (bottom - top > h * 0.25 && (top > y || bottom < y + h)) clear[slot] = [(top - y) / h, (bottom - y) / h];
    }
    const empty = [...slots.values()].filter(s => s.kind === 'picture' && s.wants === 'product' && !pictures[s.id]).map(s => s.id);
    assets[a.id] = { design: option?.id, pictures, texts, why: said.why, ...(Object.keys(clear).length ? { clear } : {}), ...(empty.length ? { empty } : {}) };
  }
  return { by: 'claude', at: new Date().toISOString(), ...(brand ? { brand } : {}), files, assets, warnings, questions: raw.questions ?? [] };
}

/** The plan put on the sheet: each asset's design (an email's sections from its design again),
 *  and the build's own copy writes cleared where the plan says the words. */
export function applyPlan(sheet: Sheet, plan: RenderPlan): Sheet {
  const planned = new Set(Object.keys(plan.assets));
  const text = Object.fromEntries(Object.entries(sheet.edits.text ?? {}).filter(([k]) =>
    ![...planned].some(id => k.startsWith(`${id}/`) || k.startsWith(`${id}~`) || (cplpModule(id) && k.startsWith(`${cplpRoot(id)}/${cplpModule(id)}/`))
      || (PAID_SIZES.has(id.split('/')[0]) && k.startsWith(`${paidRoot(id)}/`)))));
  return { ...sheet, renderPlan: plan, edits: { ...sheet.edits, text },
    assets: sheet.assets.map(a => plan.assets[a.id]?.design ? { ...a, variant: plan.assets[a.id].design!, parts: undefined } : a) };
}

/** What the planner is told about each asset: its id, format, size, and the brief's script for it. */
export function planAssets(sheet: Sheet) {
  // Paid social is one ad in three sizes: planned once, on the 1x1 (the 4x5 and 9x16 take its plan).
  return sheet.assets.filter(a => !PAID_SIZES.has(a.format) || a.format === 'paid-social-1x1'
      || !sheet.assets.some(x => x.format === 'paid-social-1x1' && paidRoot(x.id) === paidRoot(a.id)))
    .map(a => ({ id: a.id, format: a.format, label: a.label, size: a.size,
      hint: [a.format === 'paid-social-1x1' ? 'THE PAID SOCIAL AD: one ad drawn at 1x1, 4x5 and 9x16 from this plan -- choose a layout, pictures and words that work at all three sizes' : '',
        a.copy.title, a.copy.body].filter(Boolean).join(' / ') || undefined }));
}

/** The files the planner is told about: the brief's, with what each is. */
export function planFiles(sheet: Sheet, library: UserMedia[], reads: Record<string, FileRead>) {
  const mine = new Set(sheet.media ?? []);
  return library.filter(m => mine.has(m.id) && reads[m.id]).map(m => ({ ...reads[m.id], id: m.id, name: m.name }));
}
