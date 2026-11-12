/** The brief's own files, fed into a campaign's slots: its photos into the photo
 *  slots (a background, a framed photo, a hero), its products into the cut-out
 *  slots, its logo into the logo slots -- until a designer picks something else
 *  for a slot, and again after a reset. Read at render time, never written into
 *  the edits, so a reset returns a slot to the brief's picture.
 *
 *  Which files are the brief's is the campaign's own list (Sheet.media: what its
 *  Wrike attachments, zips, dropped files and catalogue SKUs added to the media
 *  library). The photos are dealt across the assets in order, so neighbouring
 *  assets don't all open on the same picture, and two photo slots in one asset
 *  take different ones. On this machine; no AI. */
import { createContext, useContext } from 'react';
import type { UserMedia } from '../model/userMedia';
import type { RenderPlan } from '../sheet/types';
import { cplpRoot, cplpModule } from '../render/templates/cdp-campaigns/cplpIds';

export type Feed = {
  /** A photo for a photo slot, or nothing (a decorative panel, a product slot). */
  photo(slot: string): string | undefined;
  /** A product picture for a cut-out slot. */
  product(slot: string): string | undefined;
  /** The brief's logo: one made for a dark ground (reversed) when the slot is on one. */
  logo(dark: boolean, slot?: string): string | undefined;
  /** A text slot's planned words (a campaign with a render plan). */
  text?(slot: string): string | undefined;
  /** The slot's planned picture is a product shot: shown whole and cut out, not cropped to fill, in
   *  this band of the slot (top, bottom, as fractions); null when it isn't one. */
  whole?(slot: string): [number, number] | null;
  /** A slot the plan leaves empty (a product slot it gave nothing). */
  empty?(slot: string): boolean;
  /** The brand page's modules the campaign has (billboard, callout-1, card-2…), for its page preview. */
  modules?(root: string): string[];
  /** A brand page module's design (a callout's image side, a card on a photo). */
  moduleDesign?(root: string, module: string): string | undefined;
};

/** The campaign's own files and its assets' order, given by whoever draws the campaign. */
export const BriefFiles = createContext<{ files: string[]; order: string[]; plan?: RenderPlan } | null>(null);
/** The feed for the asset being drawn (One.tsx). */
export const FeedCtx = createContext<Feed | null>(null);

const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

export function briefFeed(library: UserMedia[], files: string[], order: string[], assetId: string): Feed | null {
  const rank = new Map(files.map((id, i) => [id, i]));
  const mine = library.filter(m => rank.has(m.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  if (!mine.length) return null;
  const at = Math.max(0, order.indexOf(assetId));
  // An EPS's own low-resolution preview is a last resort, not a photo to open on.
  const photos = mine.filter(m => m.kind === 'photo' && !m.tags.includes('preview'));
  const products = mine.filter(m => m.kind === 'product');
  const main = products.filter(m => !m.tags.includes('angle'));
  const logos = mine.filter(m => m.kind === 'brand');
  // The asset's background takes the asset's photo, a framed photo the next, numbered tiles and
  // products the ones after in turn; any other photo slot one by its name.
  const role = (slot: string) => {
    const own = slot.startsWith(assetId) ? slot.slice(assetId.length) : slot;
    const n = /\/(?:tile|product)-(\d+)\//.exec(own);
    return /\/background\//.test(own) ? 0 : /\/frame\//.test(own) ? 1 : n ? Number(n[1]) + 1 : hash(own);
  };
  // Content an asset shares with another (the brand page's desktop and mobile: `cplp/...`) is dealt
  // the same on both.
  const deal = (list: UserMedia[], slot: string) =>
    list.length ? list[((slot.startsWith(`${assetId}/`) ? at : 0) + role(slot) - (/\/product-\d+\//.test(slot) ? 2 : 0)) % list.length].file : undefined;
  return {
    // A decorative panel, a layout's light ground or the box behind a block of copy keeps its own picture.
    photo: slot => /\/(panel|ground|product|collage|text-container)\//.test(slot) ? undefined : deal(photos, slot),
    product: slot => deal(main.length ? main : products, slot),
    // An uploaded logo can't be recoloured, so one made for the ground comes first, then a vector.
    logo: dark => [...logos].sort((a, b) =>
      (+(b.tags.includes('reversed') === dark) - +(a.tags.includes('reversed') === dark)) || (+b.vector - +a.vector))[0]?.file,
  };
}

/** A campaign's render plan as a feed (Sheet.renderPlan, src/sheet/plan.ts): each slot exactly what
 *  the plan says -- its picture (a library file), its logo, its words -- and nothing dealt. A slot the
 *  plan leaves out keeps the design's own. The brand page's shared slots (`cplp/...`) read the plan
 *  of whichever page asset is drawn. */
export function planFeed(plan: RenderPlan, library: UserMedia[], assetId: string): Feed {
  const root = cplpRoot(assetId), ids = Object.keys(plan.assets);
  /** The plan entry a slot belongs to, and the slot's id within it: the asset's own, or -- for the
   *  brand page's shared content -- whichever asset is that module (the drawn one first). */
  const where = (slot: string): [RenderPlan['assets'][string] | undefined, string] => {
    if (slot.startsWith(`${assetId}/`)) return [plan.assets[assetId], slot.slice(assetId.length + 1)];
    if (slot.startsWith(`${root}/`)) {
      const [module, ...rest] = slot.slice(root.length + 1).split('/');
      const owner = [assetId, ...ids].find(id => plan.assets[id] && cplpRoot(id) === root && cplpModule(id) === module);
      return [owner ? plan.assets[owner] : undefined, rest.join('/')];
    }
    return [plan.assets[assetId], slot];
  };
  const file = (id?: string) => id ? library.find(m => m.id === id)?.file : undefined;
  const pic = (slot: string) => { const [p, r] = where(slot); return file(p?.pictures[r]); };
  return {
    photo: pic, product: pic,
    // No logo planned (the brief sent none): the brand's name set as a wordmark, never another brand's logo.
    logo: (dark, slot) => { const [p, r] = where(slot ?? `${assetId}/brand/0`); return file(p?.pictures[r] ?? p?.pictures['brand/0']) ?? wordmark(plan.brand, dark); },
    empty: slot => { const [p, r] = where(slot); return !!p?.empty?.includes(r); },
    text: slot => { const [p, r] = where(slot); return p?.texts[r]; },
    whole: slot => { const [p, r] = where(slot), f = p?.pictures[r]; return f && plan.files[f]?.kind === 'product' ? p?.clear?.[r] ?? [0, 1] : null; },
    modules: r => [...new Set(ids.filter(id => cplpRoot(id) === r).map(cplpModule).filter((m): m is string => !!m && m !== 'page'))],
    moduleDesign: (r, module) => plan.assets[ids.find(id => cplpRoot(id) === r && cplpModule(id) === module) ?? '']?.design,
  };
}

/** A brand's name as a wordmark (an SVG): what a logo slot shows when the brief sent no logo file. */
export function wordmark(name: string | undefined, white: boolean): string | undefined {
  if (!name?.trim()) return undefined;
  const text = name.trim().toUpperCase().replace(/[<&>"]/g, ''), w = Math.round(text.length * 62 + 20);
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 100">`
    + `<text x="50%" y="74" text-anchor="middle" font-family="'Helvetica Neue', Helvetica, sans-serif" font-weight="800" font-size="86" letter-spacing="2" fill="${white ? '#fff' : '#121212'}">${text}</text></svg>`);
}

/** A text slot's words: the plan's, else the design's own (`fallback`). */
export const usePlanText = (id: string, fallback: string) => useContext(FeedCtx)?.text?.(id) ?? fallback;
