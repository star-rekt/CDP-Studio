// A dissected campaign: every asset type it contains, each with its own
// treatment, plus the direction that ties them together.
//
// Selecting by nearest aspect ratio was wrong. A 1440x480 CPLP tile and a
// 1414x239 campaign banner are close in shape and could not be less alike --
// one is a photograph with a category name reversed out at 0.519 cap height,
// the other is type reversed out of an accent field. Asset type is the key.

import dissections from "./dissections.json";
import assetClasses from './asset-classes.json';

export type Register = "display" | "sentence";
export type ElementRole = "photo-bleed" | "texture" | "photo-tile" | "copy-field" | "accent-field" | "plate";

export type DissectedElement = {
  role: ElementRole;
  rect: [number, number, number, number];
  radius?: number | null;
  strokeColor?: string | null;
  strokeW?: number | null;
  signatureShape?: boolean;
  note?: string;
};

export type DissectedAsset = {
  type: string;
  nodeId: string;
  size: [number, number];
  ground: { role: ElementRole; fill?: string | null } | null;
  elements: DissectedElement[];
  copy: {
    rect: [number, number, number, number];
    align: "left" | "centre" | "right";
    tone: "ink" | "cream";
    register: Register;
    offerLines: number;
    capHeight: number;
  } | null;
  accent: { hue: string; roles: string[] } | null;
  signature: boolean;
  note?: string;
  ignored?: Array<{ what: string; count?: number; why: string }>;
};

export type Dissection = {
  campaign: string;
  fileKey: string;
  type: string;
  direction: {
    signatureDevice?: {
      /** Absent when the device is not an outline — a band, a colour, a mark. */
      path?: Array<{ windingRule: string; data: string }>;
      nativeSize: [number, number];
      strokeColor: string | null;
      strokeW: number | null;
      /** Rounds the corners of the generated outline. Zero is a real choice —
       *  several campaigns are deliberately sharp — so absent means unknown,
       *  not square. */
      cornerRadius?: number;
      appearsOn: string[];
      absentFrom: string[];
    };
    accentBySurface?: Record<string, unknown>;
    offerForm?: Record<string, unknown>;
  };
  assets: DissectedAsset[];
};

/** Asset type from the frame being built. Size is what every render path has,
 *  and in this system size identifies the placement unambiguously. */
export function assetTypeForSize(w: number, h: number): string | null {
  const near = (a: number, b: number) => Math.abs(a - b) <= 8;
  // Hero artboards are drawn a little under size in practice: SC26_0021's is
  // 1418x906. A tight tolerance sent it to the aspect fallback.
  if (w >= 1380 && w <= 1470 && h >= 870 && h <= 950) return "hero-desktop";
  if (near(w, 375) && h > 400) return "hero-mobile";
  if (near(w, 1080) && near(h, 1080)) return "paid-social-1x1";
  if (near(w, 1080) && near(h, 1350)) return "paid-social-4x5";
  if (near(w, 1080) && near(h, 1920)) return "paid-social-9x16";
  if (near(w, 1440) && near(h, 480)) return "cplp-tile";
  if (near(w, 1414) && near(h, 164)) return "gt";
  if (near(w, 1414) && near(h, 239)) return "cb";
  if (near(w, 1516) && h < 200) return "text-link";
  if (near(w, 1200) && h > 400) return "email-hero";
  if (near(w, 375) && h < 220) return "compact-mobile";
  // Measured in SC26_0004 (image instances 1:489 and 1:523 at 1418x80, and
  // 1:472/1:473 at 399x74) and in SC26_0021 (1:464/1:479 at 1378x78, 1:515/1:486
  // at 388x72). A brief's "Text Banner"/"TB" request had no asset type at all,
  // so it fell to the banner-class aspect fallback or to nothing.
  if (w >= 1370 && w <= 1430 && h >= 60 && h <= 110) return "text-banner";
  if (w >= 380 && w <= 410 && h >= 55 && h <= 95) return "text-banner-mobile";
  // Measured in SC26_0020 as six CategorySteal_* frames at 1080x1440.
  if (near(w, 1080) && near(h, 1440)) return "category-steal";
  return null;
}

/** Mobile falls back to its desktop counterpart's treatment; a social ratio
 *  falls back to another social ratio before anything else. */
/** Asset types that may stand in for one another, from authored data.
 *  Substitution across classes is what let a 1418x906 hero ground a 1414x164
 *  GT: the shapes are not comparable and the result reads as nothing. */
const CLASS_OF: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  for (const [name, body] of Object.entries(
    (assetClasses as { classes: Record<string, { members: string[] }> }).classes))
    for (const t of body.members) out[t] = name;
  return out;
})();

/** Exported so a borrow follows the SAME declared relation the matcher uses.
 *  Two tables saying which format may stand in for which is how they drift. */
export const RELATED: Record<string, string[]> = {
  "hero-mobile": ["hero-desktop"],
  "paid-social-1x1": ["paid-social-4x5", "paid-social-9x16"],
  "paid-social-4x5": ["paid-social-1x1", "paid-social-9x16"],
  "paid-social-9x16": ["paid-social-4x5", "paid-social-1x1"],
  "compact-mobile": ["gt", "cb"],
  "email-hero": ["hero-desktop"],
};

export type AssetMatch = {
  campaign: string;
  /** The promotion type of the campaign this asset came from. Carried out so a
   *  caller can tell whether the reference is of the brief's own family; the
   *  selection here is by asset type and knows nothing of the brief. */
  campaignType: string;
  asset: DissectedAsset;
  direction: Dissection["direction"];
  matchedBy: "type" | "related" | "aspect";
  note?: string;
};

export function findAsset(fileKey: string, w: number, h: number, all = dissections as unknown as Dissection[]): AssetMatch | null {
  const d = all.find(x => x.fileKey === fileKey);
  if (!d) return null;
  const wanted = assetTypeForSize(w, h);
  const pick = (a: DissectedAsset, matchedBy: AssetMatch["matchedBy"], note?: string): AssetMatch =>
    ({ campaign: d.campaign, campaignType: d.type, asset: a, direction: d.direction, matchedBy, note });

  if (wanted) {
    // Rank the candidates rather than taking the first. The corpus grew from 81
    // hand-interpreted assets to 3077 measured ones, so "the first asset of this
    // type" became a nested fragment or an export rather than the campaign's
    // actual artwork. Order: an interpreted record, then a top-level one, then
    // the largest — a bigger frame is the deliverable and a smaller one of the
    // same type is a crop or a module inside it.
    const rank = (a: DissectedAsset) => {
      const x = a as unknown as {
        interpreted?: boolean; nestedIn?: string;
        copy?: { capHeight?: number | null } | null;
      };
      // An asset whose ink is taller than its own frame is a spec block or a
      // sandbox fragment, not artwork. Selecting one made the renderer scale
      // type to 130% of frame height, because offer scale is driven by this cap.
      const fits = !(x.copy && typeof x.copy.capHeight === 'number' && x.copy.capHeight > 1);
      return (fits ? 8 : 0) + (x.interpreted ? 4 : 0) + (x.nestedIn ? 0 : 2);
    };
    const areaOf = (a: DissectedAsset) => {
      const s = (a as unknown as { size?: [number, number] }).size;
      return s ? s[0] * s[1] : 0;
    };
    const candidates = d.assets.filter(a => a.type === wanted)
      .sort((x, y) => rank(y) - rank(x) || areaOf(y) - areaOf(x));
    if (candidates.length) return pick(candidates[0], "type");
    for (const r of RELATED[wanted] ?? []) {
      const rel = d.assets.filter(a => a.type === r)
        .sort((x, y) => rank(y) - rank(x) || areaOf(y) - areaOf(x))[0];
      if (rel) return pick(rel, "related", `${d.campaign} has no ${wanted}; used its ${r} treatment.`);
    }
  }
  // Last resort, and only WITHIN the requested type's own class. Falling back
  // on nearest aspect across the whole campaign is what grounded every site
  // banner on a hero: SC26_0021 carries no gt, cb, cplp-tile or text-link in
  // its dissection, so all four took its 1418x906 hero and composed an 8.6:1
  // strip from a 1.56:1 board. Returning null instead leaves that asset
  // ungrounded, which the build reports -- a visible gap beats wrong artwork.
  const klass = wanted ? CLASS_OF[wanted] : undefined;
  // A RECOGNISED type with no class is not substituted for at all.
  if (wanted && !klass) return null;
  const aspect = w / h;
  // An unrecognised size has no class to reason about, so the nearest shape in
  // the campaign is the only thing on offer and it is reported as such. A
  // recognised type is held to its own class.
  const pool = klass ? d.assets.filter(a => CLASS_OF[a.type] === klass) : d.assets;
  // Same ranking as the exact and related paths: an asset whose ink exceeds its
  // own frame is never chosen, however close its shape. A GT request was landing
  // on a sandbox fragment measuring 1.304 of frame height.
  const fits = (a: DissectedAsset) => {
    const c = (a as unknown as { copy?: { capHeight?: number | null } | null }).copy;
    return !(c && typeof c.capHeight === 'number' && c.capHeight > 1);
  };
  const nearest = pool.slice().sort((x, y) =>
    (fits(y) ? 1 : 0) - (fits(x) ? 1 : 0) ||
    Math.abs(x.size[0] / x.size[1] - aspect) - Math.abs(y.size[0] / y.size[1] - aspect))[0];
  if (!nearest) return null;
  return pick(nearest, "aspect",
    `No ${wanted ?? w + "x" + h} in ${d.campaign}; fell back to the nearest `
    + `${klass ? klass + " " : ""}shape, its ${nearest.type}.`);
}

/** Every dissected campaign of a promotion family, in corpus order and with no
 *  ranking applied. Which campaign of a family a build replays first decides
 *  which published composition every default build looks like, so it is a
 *  design choice and is declared in type-affinity.json (withinFamily), not
 *  sorted here. */
export function campaignsOfType(type: string, all = dissections as unknown as Dissection[]): Dissection[] {
  return all.filter(d => d.type === type);
}

/** What a dissected reference actually carries, for intake to report.
 *
 *  A reference answered from the bundled dissections has no live-measured
 *  boards, so counting `boards` showed "0 boards" for a reference that was
 *  fully loaded and usable. What the author needs to know is which formats
 *  will ground and which will not. */
export function dissectedAssets(fileKey: string, all = dissections as unknown as Dissection[]):
  { campaign: string; count: number; types: string[]; notDissected: string[] } | null {
  const d = all.find(x => x.fileKey === fileKey);
  if (!d) return null;
  const cov = (d as unknown as { coverage?: { notDissected?: string[] } }).coverage;
  // DISTINCT formats, first-occurrence order. Every top-level node of every
  // page is now dissected, so a campaign holds up to 202 assets and 13 of them
  // can be hero-desktop; `assets.map` printed the same format name 13 times and
  // the reference confirmation became unreadable. `count` keeps the node total
  // honest alongside the format list.
  const types: string[] = [];
  for (const a of d.assets) if (!types.includes(a.type)) types.push(a.type);
  return { campaign: d.campaign, count: d.assets.length, types,
    notDissected: cov && Array.isArray(cov.notDissected) ? cov.notDissected : [] };
}

export function dissectionCoverage(fileKeys: string[], all = dissections as unknown as Dissection[]) {
  const have = new Map(all.map(d => [d.fileKey, d]));
  return {
    dissected: fileKeys.filter(k => have.has(k)).map(k => have.get(k)!.campaign),
    missing: fileKeys.filter(k => !have.has(k)),
  };
}
