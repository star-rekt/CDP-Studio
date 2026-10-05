// Turns measured reference boards into the numbers the renderer uses.
//
// The split this preserves: the renderer holds no measured values of its own.
// It asks here, and here answers from published work — either boards the user
// linked for this run, or the standing corpus when they linked none. Every
// answer carries where it came from, so a board can be traced back.

import derived from "./derived-invariants.json";
import dissections from "./dissections.json";
import affinity from "./type-affinity.json";
import specIndex from "./reference-specs.json";
import { findSpec, type ReferenceSpec, type SpecElement } from "./reference-spec";
import { campaignsOfType, findAsset, type AssetMatch, type Dissection } from "./dissection";
import { variablesFor, archetypeOf, type ReferenceVariables } from "./variables";
import { variantsOf } from "./nearest";
import type { ReplayElement } from "./exploration";
import type { BoardMeasure, ReferenceBoards, DesignVariables } from "./board-measure";

export type Sourced<T> = { value: T; source: string; n: number; grounded: boolean };
const sourced = <T,>(value: T, source: string, n = 0, grounded = false): Sourced<T> =>
  ({ value, source, n, grounded });

type Span = { min: number; max: number; median: number; n: number };
const span = (xs: Array<number | null | undefined>): Span | null => {
  const v = xs.filter((x): x is number => typeof x === "number" && isFinite(x)).sort((a, b) => a - b);
  return v.length ? { min: v[0], max: v[v.length - 1], median: v[(v.length - 1) >> 1], n: v.length } : null;
};
const top = (xs: Array<string | null | undefined>, fallback: string): string => {
  const t: Record<string, number> = {};
  for (const x of xs) if (x) t[x] = (t[x] ?? 0) + 1;
  const k = Object.keys(t).sort((a, b) => t[b] - t[a]);
  return k.length ? k[0] : fallback;
};

// --- the standing corpus ----------------------------------------------------
const roles = (derived as any).cornerRadius.roles as Array<any>;
const role = (id: string) => roles.find(r => r.id === id);
const PLATE_CLUSTERS: Record<string, number> = (() => {
  const r = role("code-plate");
  const out: Record<string, number> = {};
  for (const k of Object.keys(r.observed)) if (k !== "bimodal" && k !== "trimodal") out[k] = r.observed[k].k;
  return out;
})();
const CTA_K = role("cta-pill").observed.mean as number;
const PHOTO_K = role("photo-tile").observed.mean as number;
const PLATE_W = ((derived as any).invariants.find((i: any) => i.id === "code-plate-width-ratio").value) as number;
/** Promotion types with no dissected references of their own borrow the nearest
 *  family: a spend-and-save is composed like a bump, because the offer leads and
 *  a code is expected. The substitution is reported, never silent. */
// Empty now that a spend-and-save campaign is dissected (SC26_0015). The map
// exists for a promotion type the corpus carries NO campaign of: such a type
// names the family it composes like, and the borrow is reported. Leaving
// "spend-save": "bump" here would have kept borrowing a percentage lockup
// while a dollar-offer reference sat unused in the corpus.
export const NEAREST_FAMILY: Record<string, string> = {};

export type NearestGround = {
  fileKey: string; campaign: string; campaignType: string;
  /** The brief's own family carried the chosen campaign, rather than a borrow. */
  exact: boolean;
  chain: string[];
};
/** With no reference supplied at all, the campaigns the plugin carries of the
 *  closest promotion family, in the order declared for that family. A RANKED
 *  list rather than one campaign: the replay takes its ground, imagery and
 *  accent geometry from the chosen campaign, so returning one would make every
 *  variant of a default build the same composition. The alternative was medians
 *  pooled across all twelve campaigns, which is a composition nobody published.
 *  Both orderings -- which family is closest, and which campaign of it leads --
 *  are declared data, never a chain of conditions or a sort. */
const nearestInCorpus = (campaignType: string): NearestGround[] => {
  const chains = (affinity as any).chains as Record<string, string[]>;
  const chain = chains[campaignType] ?? ((affinity as any).default as string[]);
  const within = (affinity as any).withinFamily as Record<string, string[]>;
  for (const t of chain) {
    const have = campaignsOfType(t);
    if (!have.length) continue;
    const declared = within[t] ?? [];
    // Declared order first; a campaign the corpus holds but the list does not
    // name follows in corpus order, so newly dissected work is reachable
    // without an edit to the guide.
    const ranked = declared
      .map(k => have.find(d => d.fileKey === k))
      .filter((d): d is Dissection => !!d)
      .concat(have.filter(d => declared.indexOf(d.fileKey) < 0));
    return ranked.map(d => ({ fileKey: d.fileKey, campaign: d.campaign, campaignType: d.type, exact: t === campaignType, chain }));
  }
  return [];
};
/** Prefixes the chosen campaign wherever a reference is named, so a corpus
 *  neighbour is never read as a board the user linked. */
const NEAREST_LABEL = "standing corpus, nearest campaign: ";
/** The promotion family a reference belongs to, taken from its dissection. Null
 *  when the plugin carries no dissection for it, which ranks it with the rest
 *  rather than against them. */
const familyOf = (fileKey: string): string | null => {
  const m = findAsset(fileKey, 1440, 920);
  return m ? m.campaignType : null;
};

const plateHeightFor = (campaignType: string) => {
  const d = (derived as any).demotedFromInvariant.find((x: any) => x.id === "code-plate-height-ratio");
  const slice = d.byType[campaignType];
  if (slice) return sourced(slice.median as number, "corpus/" + campaignType, slice.n);
  const all = Object.values(d.byType) as any[];
  const min = Math.min(...all.map(s => s.min)), max = Math.max(...all.map(s => s.max));
  return sourced((min + max) / 2, "corpus/pooled (widened)", all.reduce((s, x) => s + x.n, 0));
};

export type Bundle = {
  index: number; reference: string; referenceName: string | null; boards: number;
  capHeight: number | null; cropWindow: number | null; margin: number | null;
  archetype: string; accent: string; copySide: string; grain: boolean;
  plateCluster: string; widened: boolean; notes: string[];
  /** The variables that construct the layout, and the board they came from. */
  vars: DesignVariables | null; refAspect: number; sourceBoard: string | null;
  /** An interpreted spec, when one has been cached for this reference. Roles
   *  are named here, so a texture is never mistaken for a photograph. */
  spec: ReferenceSpec | null;
  /** A dissected asset of the same TYPE as the frame being built. Outranks the
   *  flat spec, which selects by shape and cannot tell a CPLP tile from a
   *  campaign banner. */
  match: AssetMatch | null;
  /** The reference's design variables for this format, moved along the declared
   *  axes for this variant. This is what makes three variants three points in
   *  variable space rather than three hand-authored recipes, and it is where a
   *  cap height arrives from even when no live board was read. */
  rv: ReferenceVariables | null;
  /** Which variables this variant moved away from the reference's own values. */
  rvMoved: string[];
};

/** Converts a dissected asset into the shape the replay draws. The asset states
 *  its own ground, elements and copy; the campaign direction supplies the
 *  signature device, but only for the asset types it actually appears on. */
export function elementsFromAsset(m: AssetMatch, w: number, h: number): ReplayElement[] {
  const out: ReplayElement[] = [];
  const push = (role: string, r: [number, number, number, number], e?: Partial<DissectedElementLike>) => {
    const box = { x: r[0] * w, y: r[1] * h, width: r[2] * w, height: r[3] * h };
    out.push({
      box, kind: "rect", path: null,
      fill: role === "photo-bleed" || role === "photo-tile" ? "image" : "solid",
      fillColor: (e && e.fill) ?? null,
      strokeColor: (e && e.strokeColor) ?? null,
      strokeWeight: e && e.strokeW != null ? Math.max(0.5, e.strokeW * box.width) : null,
      strokeAlign: "CENTER", radius: (e && e.radius) ?? null,
      holdsText: false, coversFrame: r[2] >= 0.97 && r[3] >= 0.97, role,
    });
  };
  const a = m.asset;
  if (a.ground) push(a.ground.role, [0, 0, 1, 1], { fill: a.ground.fill ?? null });
  // `?? []` because an asset with no structural elements omits the key: the
  // corpus is stored minified with empty values stripped, and an absent key
  // and an empty array mean the same thing.
  for (const e of a.elements ?? []) push(e.role, e.rect, e);

  // Nested imagery: the campaign carries an outer photograph shaped by the
  // stepped path and an inner duplicate of it. The OUTER is the photograph --
  // it is stepped so the ground shows through the notch where the copy sits.
  // Keeping the inner instead left a hollow staircase across the frame and a
  // narrow strip of imagery beside it.
  const photos = out.filter(e => e.fill === "image");
  if (photos.length > 1) {
    // Strictly smaller, or two identical rects each "contain" the other and
    // both get dropped -- which is what happened to the CPLP tile, whose
    // ground and only element are the same full-frame photograph.
    const area = (e: ReplayElement) => e.box.width * e.box.height;
    // A full-bleed ground contains every tile by definition, so it can never
    // be the container in this test -- otherwise a band's photograph is
    // deleted for sitting on top of the ground it is meant to sit on.
    const contained = photos.filter(p => photos.some(o => o !== p && !o.coversFrame &&
      area(p) < area(o) * 0.999 &&
      p.box.x >= o.box.x - 2 && p.box.y >= o.box.y - 2 &&
      p.box.x + p.box.width <= o.box.x + o.box.width + 2 &&
      p.box.y + p.box.height <= o.box.y + o.box.height + 2));
    for (const c of contained) out.splice(out.indexOf(c), 1);
  }
  // Imagery is NOT pulled clear of the copy. The notch, cut after the copy is
  // laid out, is what keeps the two from colliding; moving the photograph away
  // as well shrank it to a sliver and left the notch nothing to cut.

  const dev = m.direction.signatureDevice;
  // The device is channel-scoped. Applying it where the campaign never used it
  // is as wrong as dropping it where the campaign did.
  // Not every signature is an outline. SC26_0058's is an accent band and
  // SC26_0021's is a pair of small gold marks, so the device carries no path
  // and the asset's own elements already describe it.
  if (dev && a.signature && dev.path && dev.path.length) {
    for (const el of out) {
      const isSig = (a.elements ?? []).some(e => e.signatureShape &&
        Math.abs(e.rect[0] * w - el.box.x) < 2 && Math.abs(e.rect[1] * h - el.box.y) < 2);
      if (!isSig) continue;
      el.kind = "vector"; el.path = dev.path;
      // Keep the radius. Nulling it made every replayed outline sharp, while the
      // references round theirs between 7 and 35.
      if (dev.cornerRadius !== undefined) el.radius = dev.cornerRadius;
      if (!el.strokeColor && dev.strokeColor) {
        el.strokeColor = dev.strokeColor;
        el.strokeWeight = dev.strokeW != null ? Math.max(0.5, dev.strokeW * el.box.width) : el.strokeWeight;
      }
    }
  }
  return out;
}
type DissectedElementLike = { fill?: string | null; strokeColor?: string | null; strokeW?: number | null; radius?: number | null };

/** Converts a cached spec into the shape the replay draws. The elements are
 *  already curated -- duplicates, wordmarks and plates were removed at
 *  interpretation time -- so nothing is filtered here. */
export function elementsFromSpec(spec: ReferenceSpec, w: number, h: number): ReplayElement[] {
  const out: ReplayElement[] = [];
  const push = (role: string, r: [number, number, number, number], e?: Partial<SpecElement>) => {
    const box = { x: r[0] * w, y: r[1] * h, width: r[2] * w, height: r[3] * h };
    out.push({
      box, kind: e && e.path && e.path.length ? "vector" : "rect", path: (e && e.path) ?? null,
      fill: role === "texture" || role === "accent-field" ? "solid"
        : role === "photo-bleed" || role === "photo-tile" ? "image" : "solid",
      fillColor: (e && e.fill) ?? null,
      strokeColor: (e && e.strokeColor) ?? null,
      strokeWeight: e && e.strokeW != null ? Math.max(0.5, e.strokeW * box.width) : null,
      strokeAlign: "CENTER", radius: (e && e.radius) ?? null,
      holdsText: false, coversFrame: r[2] >= 0.97 && r[3] >= 0.97, role,
    });
  };
  if (spec.ground) push(spec.ground.role, [0, 0, 1, 1], { fill: spec.ground.fill ?? null });
  for (const e of spec.elements) push(e.role, e.rect, e);

  const sig = spec.signature;
  if (sig && sig.applyTo !== "none" && sig.path.length) {
    const photos = out.filter(e => e.fill === "image" && !e.coversFrame);
    const targets = sig.applyTo === "all-photos" ? photos
      : photos.slice().sort((a, b) => b.box.width * b.box.height - a.box.width * a.box.height).slice(0, 1);
    for (const t of targets) {
      // Only where the board did not already state a treatment of its own. An
      // element with its own outline or border is already the designer's
      // decision, and the signature must not overwrite it.
      if ((t.path && t.path.length) || t.strokeColor) continue;
      t.kind = "vector";
      t.path = sig.path;
      t.radius = null;                       // the outline replaces the corner radius
      if (sig.strokeColor) {
        t.strokeColor = sig.strokeColor;
        t.strokeWeight = sig.strokeW != null ? Math.max(0.5, sig.strokeW * t.box.width) : t.strokeWeight;
      }
    }
  }
  return out;
}

/** The bundled dissection for a file, if the plugin carries one. */
const dissectionFor = (fileKey: string) =>
  (dissections as unknown as Dissection[]).find(d => d.fileKey === fileKey) ?? null;

export class Grounding {
  readonly campaignType: string;
  /** Whether the offer or the sale name carries the composition. The brief
   *  states it and the renderer reads it here, so a named sale stops being
   *  rendered as a bump. */
  readonly leadsWith: "offer" | "sale-name";
  readonly groups: ReferenceBoards[];
  /** Set only when the build supplied no reference and was grounded on a corpus
   *  campaign instead, so the report can say which one and why. The head of
   *  `ranked`, which is what variant one replays. */
  readonly nearest: NearestGround | null;
  /** The corpus campaigns the variants replay, in declared order: variant N
   *  takes entry N. Empty whenever a reference was supplied. */
  readonly ranked: NearestGround[];
  /** The reference family this brief wants, after the nearest-family
   *  substitution, so a spend-save is not reported as mismatched with a bump. */
  private readonly family: string;
  constructor(campaignType: string, groups: ReferenceBoards[] = [],
              leadsWith: "offer" | "sale-name" = "offer") {
    this.campaignType = campaignType;
    this.leadsWith = leadsWith;
    this.family = NEAREST_FAMILY[campaignType] ?? campaignType;
    // A reference is usable when the plugin carries its dissection, even with
    // no boards read from the file. The embedded data is authoritative, so
    // requiring a REST fetch first would make a token necessary for the twelve
    // campaigns already shipped.
    const usable = groups.filter(g => g.boards.length > 0 || !!findAsset(g.fileKey, 1440, 920));
    // Nothing supplied: ground on the nearest campaign by promotion family
    // rather than on corpus medians. A reference that WAS supplied and did not
    // land is a different case -- the build says so instead of quietly
    // substituting a campaign the user never asked for.
    // One group per ranked campaign, so bundles() can give each variant a
    // different published composition instead of cycling a list of one.
    this.ranked = groups.length === 0 ? nearestInCorpus(campaignType) : [];
    this.nearest = this.ranked.length ? this.ranked[0] : null;
    for (const n of this.ranked)
      usable.push({ fileKey: n.fileKey, name: NEAREST_LABEL + n.campaign, boards: [], scanned: 0 });
    // References of the brief's own promotion family go first: a named sale
    // grounded in a bump replays the bump composition verbatim, which is what
    // sent every Memorial Day build through a bump's lockup. A single
    // reference is the user's explicit choice and is never reordered -- it is
    // used as given, and the mismatch is reported instead.
    // Only a KNOWN mismatch is demoted. An undissected reference -- a page the
    // user measured here, which carries fileKey "local" and is the only
    // reference that works without a Figma token -- has an unknown family, not
    // a wrong one, and must keep the order the user gave it.
    // Corpus campaigns are exempt: their order is the declared one and ranking
    // it against the brief's family would scramble the guide's choice of which
    // campaign each variant replays.
    const fam = (g: ReferenceBoards) => familyOf(g.fileKey);
    this.groups = usable.length > 1 && !this.nearest
      ? usable.filter(g => { const f = fam(g); return f === null || f === this.family; })
          .concat(usable.filter(g => { const f = fam(g); return f !== null && f !== this.family; }))
      : usable;
  }
  get grounded() { return this.groups.length > 0; }
  /** Which of the three grounds a build ran on. A corpus neighbour has to be
   *  distinguishable from a board the user linked AND from the seeded recipe,
   *  or a report cannot say what was replayed. */
  get groundMode(): "references" | "corpus-nearest" | "ungrounded" {
    return this.nearest ? "corpus-nearest" : this.grounded ? "references" : "ungrounded";
  }
  get boardCount() { return this.groups.reduce((n, g) => n + g.boards.length, 0); }
  /** What each reference actually brings, counting the bundled dissection when
   *  no live board was read.
   *
   *  boardCount counts LIVE-measured boards only, and a reference answered from
   *  the plugin's own dissections has none by construction. Reporting it made a
   *  working build announce "Grounded in 0 board(s)", which reads as a failure
   *  and has been mistaken for one three times. */
  get coverage(): Array<{ name: string; boards: number; assets: number; formats: number }> {
    return this.groups.map(g => {
      const d = dissectionFor(g.fileKey);
      return {
        name: g.name ?? (d ? d.campaign : g.fileKey),
        boards: g.boards.length,
        assets: d ? d.assets.length : 0,
        formats: d ? new Set(d.assets.map(a => a.type)).size : 0,
      };
    });
  }
  /** References answered from the bundled dissections rather than a live read. */
  get dissectedOnly() { return this.groups.filter(g => !g.boards.length).map(g => g.name ?? g.fileKey); }

  private atFormat(g: ReferenceBoards, size: [number, number]): BoardMeasure[] {
    const k = size.join("x");
    return g.boards.filter(b => b.s.join("x") === k);
  }

  /** Photo corner radius, as a proportion of the tile's own short side. One
   *  value per board: tiles of different sizes carrying different radii is the
   *  thing published work never does. */
  photoRadius(w: number, h: number): Sourced<number> {
    const measured = span(this.groups.flatMap(g => g.boards.map(b => b.rad)).filter(r => r && r > 0.5));
    if (measured) return sourced(Math.round(measured.median), "references", measured.n, true);
    return sourced(Math.round(Math.min(w, h) * PHOTO_K), "corpus/photo-tile", role("photo-tile").observed.n);
  }

  /** A quarter of the button's own height. Held across bump, flash and named
   *  sale, so it is not conditioned on anything. */
  ctaRadius(ownHeight: number): Sourced<number> {
    return sourced(Math.round(ownHeight * CTA_K * 100) / 100, "corpus/cta-pill", role("cta-pill").observed.n);
  }

  /** Width is invariant; height varies by campaign type; the radius cluster is
   *  a design choice with three observed settings and no meaningful average. */
  plate(cluster?: string): Sourced<{ widthRatio: number; heightRatio: number; radiusK: number | null; clusters: string[] }> {
    // A borrowing brief replays the composition of the family it borrowed, so
    // its plate height has to come from that family too. Keyed on campaignType
    // alone, a spend-save had no byType entry and silently took the pooled
    // median -- a number no published campaign uses.
    const h = plateHeightFor(this.nearest ? this.nearest.campaignType : this.campaignType);
    const measured = span(this.groups.flatMap(g => g.boards.flatMap(b => b.pl.map(p => p[1]))));
    const heightRatio = measured ? measured.median : h.value;
    const k = cluster && cluster in PLATE_CLUSTERS ? PLATE_CLUSTERS[cluster] : null;
    return sourced(
      { widthRatio: PLATE_W, heightRatio, radiusK: k, clusters: Object.keys(PLATE_CLUSTERS) },
      measured ? "references" : h.source, measured ? measured.n : h.n, !!measured);
  }

  /** Crop tightness transfers between campaigns; the focal point does not, so
   *  only the window size is taken from a reference. */
  cropZoom(w: number, h: number, src: { width: number; height: number }, size?: [number, number]): Sourced<number> {
    const boards = size
      ? this.groups.flatMap(g => this.atFormat(g, size))
      : this.groups.flatMap(g => g.boards);
    const win = span(boards.flatMap(b => b.cr.map(c => c[0])));
    if (!win) return sourced(1, "ungrounded", 0);
    const ratio = w * src.height / (h * src.width);
    return sourced(Math.max(1, Math.round(Math.min(1, ratio) / win.median * 1000) / 1000), "references", win.n, true);
  }

  /** Constant within a campaign at a format, and 2.3x apart across campaigns —
   *  so it is never pooled across references. */
  capHeight(size: [number, number], reference?: string): Sourced<number | null> {
    const groups = reference ? this.groups.filter(g => g.fileKey === reference) : this.groups;
    for (const g of groups) {
      const s = span(this.atFormat(g, size).map(b => b.capH));
      if (s) return sourced(s.median, (g.name ?? g.fileKey) + " @ " + size.join("x"), s.n, true);
    }
    const any = span(groups.flatMap(g => g.boards.map(b => b.capH)));
    if (any) return sourced(any.median, "references (widened across formats)", any.n, true);
    return sourced(null, "ungrounded", 0);
  }

  /** One coherent bundle per reference. Mixing campaigns inside a variant put a
   *  collage's type scale on a band, where the type had no photography to sit
   *  against. Archetypes are deduped so no two variants share a layout. */
  bundles(count: number, size: [number, number]): Bundle[] {
    const alt = ["full-bleed-subject-opposite", "collage", "band", "saturated-field", "flat-field-grain-type"];
    const clusters = Object.keys(PLATE_CLUSTERS);
    const keys = this.groups.length ? this.groups.map(g => g.fileKey) : ["corpus"];
    const used: string[] = [], out: Bundle[] = [];
    for (let i = 0; i < count; i++) {
      const g = this.groups.find(x => x.fileKey === keys[i % keys.length]);
      const boards = g ? (this.atFormat(g, size).length ? this.atFormat(g, size) : g.boards) : [];
      const notes: string[] = [];
      // widened means one thing only, and a report reads it as that: the
      // reference carried no board at this size. A corpus campaign carries no
      // boards by construction, so nothing was widened and it stays off.
      const widened = !!g && !this.nearest && !this.atFormat(g, size).length;
      if (widened) notes.push((g!.name ?? g!.fileKey) + " has no board at " + size.join("x") + "; widened across its own formats");
      // A missing group means there is no ground at all. It used to claim the
      // standing corpus here, which made mode 3 (nothing landed) read exactly
      // like mode 2 (a corpus neighbour) -- the corpus note is pushed below,
      // keyed on the ranked campaign that was actually chosen.
      if (!g) notes.push("no reference board reached this build; using the seeded recipe");
      // Named on every variant, because the composition being replayed is a
      // published campaign nobody linked -- and it names THIS variant's
      // campaign, which differs per variant. Carries the chain that chose it,
      // so a borrow across families is visible rather than passing as a match.
      const near = g ? this.ranked.find(r => r.fileKey === g.fileKey) : undefined;
      if (near)
        notes.push("no reference supplied; grounded in the standing corpus on its nearest campaign, "
          + `${near.campaign} (a ${near.campaignType})`
          + (near.exact ? ", the brief's own family."
            : `; no ${this.campaignType} campaign is dissected, so the declared affinity order `
              + `${near.chain.join(" > ")} chose it.`));
      // The archetype is a property OF the reference, derived from its own
      // measured variables. It used to fall through to alt[i % alt.length]
      // whenever no LIVE board was measured -- every token-less build -- so a
      // single full-bleed flash sale was built as a collage and a band it does
      // not have, and the reference "did not come through" however correct its
      // numbers were. Variants move the declared axes WITHIN this archetype.
      const rvBase = g ? variablesFor(g.fileKey, size[0], size[1]) : null;
      let archetype = rvBase ? archetypeOf(rvBase) : top(boards.map(b => b.a), alt[i % alt.length]);
      if (!rvBase && used.indexOf(archetype) >= 0) archetype = alt.find(a => used.indexOf(a) < 0) ?? archetype;
      used.push(archetype);
      const caps = span(boards.map(b => b.capH));
      // Take the variables from the richest board of the chosen archetype: the
      // one with the most tiles, since that carries the most structure.
      const ofType = boards.filter(b => b.a === archetype);
      const src = (ofType.length ? ofType : boards)
        .slice().sort((a, b) => (b.vars?.photos.length ?? 0) - (a.vars?.photos.length ?? 0))[0];
      // A cached interpretation outranks the scraper: it names roles.
      const spec = g ? findSpec(specIndex as never, g.fileKey, null, size) ?? null : null;
      const match = g ? findAsset(g.fileKey, size[0], size[1]) : null;
      // Both notes below speak of a reference the user supplied. On the corpus
      // path nothing was supplied and nothing was "given", so neither may fire
      // -- the nearest-campaign note above already carries the borrow and its
      // cost.
      const mismatch = !this.nearest && match && match.campaignType !== this.family
        ? `${match.campaign} is a ${match.campaignType} reference; this brief is a ${this.campaignType}. `
          + "Replayed as given, with reduced precision."
        : null;
      if (mismatch) notes.push(mismatch);
      // The nearest-family borrow is a loss of precision too, so it is reported
      // rather than passing as a clean match: the reference is the closest
      // family, not the brief's own.
      if (!this.nearest && match && !mismatch && this.family !== this.campaignType)
        notes.push(`${match.campaign} is a ${match.campaignType} reference; no ${this.campaignType} `
          + `reference is dissected, so its nearest family (${this.family}) grounds this build.`);
      // The reference's design variables for this format, then moved along the
      // declared axes for THIS variant. Variant 0 is the reference unmoved, so
      // the grounded truth is always one of the three on the page.
      const baseRv = rvBase;
      const moved = baseRv ? variantsOf(baseRv, Math.max(count, i + 1), size[0], size[1])[i] : null;
      out.push({
        spec, match,
        rv: moved ? moved.vars : baseRv,
        rvMoved: moved ? moved.moved : [],
        vars: src ? src.vars : null,
        refAspect: src ? src.s[0] / src.s[1] : 1,
        sourceBoard: src ? src.n : null,
        index: i + 1, reference: g ? g.fileKey : "corpus", referenceName: g ? g.name : null,
        boards: boards.length,
        capHeight: caps ? caps.median : null,
        cropWindow: (span(boards.flatMap(b => b.cr.map(c => c[0]))) ?? { median: null } as any).median,
        margin: (span(boards.map(b => b.mg)) ?? { median: null } as any).median,
        archetype, accent: top(boards.map(b => b.ac), "#f14222"),
        copySide: top(boards.map(b => b.cs), "L"),
        grain: top(boards.map(b => (b.gr ? "on" : "off")), "off") === "on",
        plateCluster: clusters[i % clusters.length],
        widened, notes,
      });
    }
    return out;
  }
}

// One grounding per build. The renderer reads it rather than carrying numbers.
let current = new Grounding("bump");
export const setGrounding = (campaignType: string, groups: ReferenceBoards[] = [],
                             leadsWith: "offer" | "sale-name" = "offer") => {
  current = new Grounding(campaignType, groups, leadsWith);
  return current;
};
export const grounding = () => current;
