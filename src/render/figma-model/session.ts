/** The Figma-model renderer in a session: which assets it draws, what assembly made of the brief for each
 *  (kept in the session's edits as `model`), the designer's own changes on top (`modelEdits`), and how a
 *  campaign is built into them.
 *
 *  Only the lab-made designs move here -- a DESIGNS entry (designs.ts) whose board node has a capture
 *  (./data): the whole emails, the LP desktop and mobile, the PLP cards. Socials, the brand page's modules,
 *  banners and the homepage card stay as coded.
 *
 *  Kept apart on purpose: `model[id].over` is what assembly decided and is written only when a design is
 *  (re)assembled; `modelEdits[id]` is what the designer did to it. Drawn is `mergeOver` of the two, and
 *  what the designer corrected is the difference. */
import { DESIGNS, type Design } from '../templates/cdp-campaigns/designs';
import { checkContent, contentFromReader, type Content } from '../../model/briefContent';
import type { FileRead, Sheet, SheetAsset } from '../../sheet/types';
import type { UserMedia } from '../../model/userMedia';
import type { Captured, ImageOverride, LogoOverride, Overrides } from './FigmaModel';
import { assembleModel, type File } from './assemble';
import { factsOf, wordsIn, type Facts } from './facts';
import { pickDesign, briefTags, type Candidate } from './pick';
import { loadCapture, slugOfNode } from './captures';

export type ModelEntry = { slug: string; design: string; over: Overrides; needs: string[]; at: string };
/** The designer's changes: like Overrides, but a picture's entry is only what they changed of it (src, rotate, zoom, pan, upright, fit). */
export type ModelEdits = { text?: Record<string, string>; image?: Record<string, Partial<ImageOverride>>;
  hidden?: Record<string, boolean>; logo?: Record<string, LogoOverride> };
export type ModelPick = { best?: string; runnerUp?: string; forced: boolean; reasons: Record<string, string[]> };

/** The formats whose designs can be drawn by the model renderer. */
export const MODEL_FORMATS = new Set(['email-body', 'lp-desktop', 'lp-mobile', 'plp-card-desktop', 'plp-card-mobile']);

/** The lab design an asset is drawn with: its chosen design, else the format's first (the LP desktop's design 2).
 *  `design` is as One gives Cdp: for an email, the design id; otherwise the asset's variant. A mirrored one (`~flip`) is its base. */
export function designOf(format: string, design?: string): Design | undefined {
  const list = DESIGNS.filter(d => d.format === format), base = design?.replace(/~flip$/, '');
  return list.find(x => x.id === base) ?? (format === 'lp-desktop' ? list.find(x => x.id === 'design-2') : undefined) ?? list[0];
}
/** The capture slug of the design an asset is drawn with, when it has one. */
export const modelSlugOf = (format: string, design?: string): string | undefined => {
  if (!MODEL_FORMATS.has(format)) return undefined;
  const d = designOf(format, design);
  return d && slugOfNode(d.node);
};

/** What is drawn: assembly's overrides with the designer's on top. Their `false` for a hidden layer shows it again. */
export function mergeOver(base: Overrides, mine?: ModelEdits): Overrides {
  if (!mine) return base;
  const image: Record<string, ImageOverride> = { ...base.image };
  for (const [id, p] of Object.entries(mine.image ?? {})) {
    const o = { ...base.image?.[id], ...p } as ImageOverride;
    if (o.src && o.fit) image[id] = o;
  }
  return { text: { ...base.text, ...mine.text }, image, hidden: { ...base.hidden, ...mine.hidden }, logo: { ...base.logo, ...mine.logo } };
}

/** How much the designer changed, for the asset's "changed since confirming" signature. */
export const hasEdits = (m?: ModelEdits) => !!m && Object.values(m).some(v => v && Object.keys(v).length);

type Post = <T>(path: string, body: unknown) => Promise<T>;
const browserPost: Post = async (path, body) => {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? `${r.status}`); return j;
};

/** The brief's content: one Claude call (server/content.ts), checked against the brief; the brief reader's reading when Claude can't be asked. */
export async function contentOf(brief: string, name: string, post: Post): Promise<{ content: Content; said: string }> {
  try {
    const raw = (await post<{ content: Content }>('/ai/content', { brief })).content;
    const { content, dropped } = checkContent({ ...raw, products: (raw.products ?? []).filter(p => p?.name), motion: !!raw.motion }, brief);
    return { content, said: dropped.length ? `dropped (not in the brief): ${dropped.join(' | ')}` : '' };
  } catch (e) {
    return { content: contentFromReader(brief, name), said: `content from the brief reader (${e instanceof Error ? e.message : e})` };
  }
}

/** The brief's files, read (server/understand.ts: cached by address, so only new ones cost a call). */
async function filesOf(sheet: Sheet, library: UserMedia[], post: Post): Promise<{ files: File[]; reads: FileRead[] }> {
  const mine = library.filter(m => (sheet.media ?? []).includes(m.id));
  if (!mine.length) return { files: [], reads: [] };
  const { reads } = await post<{ reads: FileRead[] }>('/ai/understand', { files: mine.map(m => ({ id: m.id, file: m.file, name: m.name })), products: [] });
  const by = Object.fromEntries(reads.map(r => [r.id, r]));
  return { reads, files: mine.filter(m => by[m.id]).map(m => ({ id: m.id, src: m.file, name: m.name, read: by[m.id], catalogue: m.tags.includes('from:catalogue') })) };
}

export type BuildOptions = {
  /** Only these assets (a design switch, or assets a plan change added); else every one that can be drawn. */
  only?: string[];
  /** Choose each format's design by the pick; else the asset's own (a design the user chose). */
  pick?: boolean;
  post?: Post;
  say?: (s: string) => void;
};

/** Assembles the brief into the designs of a campaign's assets: the content (once, kept in the session), the files, the pick
 *  per format (when asked), and each asset's `over`. Returns the sheet with `edits.model`, `modelContent`, `modelPick` and each
 *  picked asset's `variant` set; everything else of the session is as it was. */
export async function modelize(sheet: Sheet, library: UserMedia[], opts: BuildOptions = {}): Promise<Sheet> {
  const post = opts.post ?? browserPost, say = opts.say ?? (() => {});
  if (sheet.templateId !== 'cdp_campaigns') return sheet;
  const assets = sheet.assets.filter(a => MODEL_FORMATS.has(a.format) && (!opts.only || opts.only.includes(a.id)));
  if (!assets.length) return sheet;

  let content = sheet.edits.modelContent, contentNote = '';
  if (!content) { say('Reading the brief…'); ({ content, said: contentNote } = await contentOf(sheet.brief.text, sheet.name, post)); }
  if (contentNote) say(contentNote);
  say('Reading the brief’s files…');
  const { files, reads } = await filesOf(sheet, library, post).catch(() => ({ files: [] as File[], reads: [] as FileRead[] }));

  // The pick, per format: the best design and the runner-up.
  const picks: Record<string, ModelPick> = { ...sheet.edits.modelPick };
  const variantOf: Record<string, string> = {};
  if (opts.pick) {
    const lifestyle = reads.filter(r => r.kind === 'lifestyle'), shots = reads.filter(r => r.kind === 'product').length;
    const brief = { content, lifestyle: lifestyle.map(r => r.orientation), shots, tags: briefTags(content, lifestyle.length, shots) };
    for (const format of new Set(assets.map(a => a.format))) {
      say(`Choosing the ${format} design…`);
      const ds = DESIGNS.filter(d => d.format === format && slugOfNode(d.node));
      if (!ds.length) continue;
      const caps = new Map<string, Captured>(await Promise.all(ds.map(async d => [d.id, await loadCapture(slugOfNode(d.node)!)] as const)));
      const facts = new Map<string, Facts>(ds.map(d => [d.id, factsOf(caps.get(d.id)!)]));
      let tags: Record<string, string[]> = {};
      try {
        tags = (await post<{ tags: Record<string, string[]> }>('/ai/concepts', { templates: ds.map(d => ({ slug: caps.get(d.id)!.slug, name: d.name,
          words: wordsIn(caps.get(d.id)!), facts: facts.get(d.id)! })) })).tags;
      } catch { /* picked on structure alone */ }
      const cands: Candidate[] = ds.map(d => ({ id: d.id, facts: facts.get(d.id)!, tags: tags[caps.get(d.id)!.slug] ?? [],
        preferred: format === 'lp-desktop' && d.id === 'design-2', placeholder: format === 'lp-desktop' && d.id === 'design-1' }));
      const p = pickDesign(format, brief, cands);
      picks[format] = { best: p.best?.id, runnerUp: p.runnerUp?.id, forced: p.forced, reasons: Object.fromEntries(p.verdicts.map(v => [v.id, v.reasons])) };
    }
  }
  // An asset's design: the pick's, else its own when it names one, else the format's best.
  const idOf = (a: SheetAsset) => (opts.pick ? picks[a.format]?.best : undefined)
    ?? (/^design-\d+$/.test(a.variant) ? a.variant : picks[a.format]?.best ?? designOf(a.format, a.variant)?.id);

  const model: Record<string, ModelEntry> = { ...sheet.edits.model };
  const at = new Date().toISOString();
  for (const a of assets) {
    const id = idOf(a), d = id ? DESIGNS.find(x => x.format === a.format && x.id === id) : undefined, slug = d && slugOfNode(d.node);
    if (!d || !slug) continue;
    say(`Assembling ${a.label}…`);
    const { over, needs } = assembleModel(await loadCapture(slug), content, files);
    model[a.id] = { slug, design: d.id, over, needs, at };
    variantOf[a.id] = d.id;
  }
  return { ...sheet, updatedAt: at,
    // A design other than the asset's own drops the email sections built for that one (the model draws the whole frame).
    assets: sheet.assets.map(a => variantOf[a.id] ? { ...a, variant: variantOf[a.id], ...(variantOf[a.id] !== a.variant ? { parts: undefined } : {}) } : a),
    edits: { ...sheet.edits, model, modelContent: content, modelPick: picks } };
}
