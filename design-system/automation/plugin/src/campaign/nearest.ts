import dissections from './dissections.json';
import affinity from './type-affinity.json';
import axesData from './variable-axes.json';
import { variablesFor, type ReferenceVariables } from './variables';
import { r3 } from '../shared/measure';

/** Picks the reference nearest to a brief, and moves its variables to make
 *  variants.
 *
 *  Selection used to be: the user's link, else corpus medians. A median of
 *  twelve compositions is a composition nobody published, and the link alone
 *  ignored whether the reference was even the same kind of promotion. This
 *  ranks real campaigns against what the brief actually asks for, then varies
 *  by moving the chosen reference's variables along declared axes.
 */

type Dissection = { campaign: string; fileKey: string; type: string; assets: { type: string }[] };
const ALL = dissections as unknown as Dissection[];
const CHAINS = (affinity as { chains: Record<string, string[]>; default: string[] });
const AXES = (axesData as {
  axes: { variable: string; kind: string; move?: number; options?: string[]; clampToCorpus?: boolean }[];
  frozen: { variable: string }[];
  rule: string;
});

/** What the brief knows before anything is grounded. */
export type BriefTarget = {
  campaignType: string;
  leadsWith: 'offer' | 'sale-name';
  expectsCode: boolean;
  /** True when the offer is a percentage; false for a dollar or spend threshold. */
  percentageOffer: boolean;
  /** How many dated states the brief asks for (launch, ends tomorrow, ends today…). */
  phases: number;
};

export type Ranked = {
  fileKey: string;
  campaign: string;
  campaignType: string;
  score: number;
  reasons: string[];
  vars: ReferenceVariables;
};

/** Score a candidate against the brief. Higher is nearer.
 *  Every term is additive and named, so a ranking can be explained rather than
 *  being an opaque distance. */
function score(t: BriefTarget, v: ReferenceVariables): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let s = 0;
  const chain = CHAINS.chains[t.campaignType] ?? CHAINS.default;
  const rank = chain.indexOf(v.campaignType);
  if (v.campaignType === t.campaignType) { s += 100; reasons.push('same promotion type'); }
  else if (rank >= 0) {
    s += 100 - rank * 25;
    reasons.push(`${v.campaignType} is ${rank === 1 ? 'the nearest' : 'a declared'} family for a ${t.campaignType}`);
  } else { reasons.push(`${v.campaignType} is not on the affinity chain for a ${t.campaignType}`); }

  // The format must be the one requested; a borrowed shape is worth much less.
  if (v.matchedBy === 'type') { s += 40; reasons.push('carries this exact format'); }
  else if (v.matchedBy === 'related') { s += 15; reasons.push(`borrows its ${v.assetType} treatment`); }
  else { s += 2; reasons.push(`nearest shape only (${v.assetType})`); }

  // A name-led brief wants a reference whose own copy block is large enough to
  // carry a sale name, which the corpus expresses as cap height.
  if (t.leadsWith === 'sale-name' && v.capHeight >= 0.15) { s += 12; reasons.push('sets type large enough to lead with a name'); }

  // A brief with no code should not ground on a board whose device IS the code plate.
  if (!t.expectsCode && v.device === 'torn-plate') { s -= 18; reasons.push('its device is a code plate and this brief has no code'); }
  if (t.expectsCode && v.device === 'torn-plate') { s += 8; reasons.push('its device carries the coupon code'); }

  // A dollar or spend-threshold offer cannot use a rotated-percentage prefix.
  if (!t.percentageOffer && v.device === 'rotated-prefix') { s -= 15; reasons.push('its device rotates a percentage prefix this offer has none of'); }

  // Phase coverage: a three-day brief grounded on a one-state board has no
  // "ends today" composition to replay.
  if (t.phases > 1 && v.phases >= t.phases) { s += 10; reasons.push(`carries ${v.phases} phases`); }
  else if (t.phases > 1 && v.phases <= 1) { s -= 6; reasons.push('carries no phase variants'); }

  // A device the generator cannot build is a known shortfall, not a reason to reject.
  if (v.deviceNeeds) { s -= 5; reasons.push(`its device needs ${v.deviceNeeds}, which the generator does not hold`); }

  return { score: s, reasons };
}

/** Every dissected campaign that can answer this format, best first. */
export function rank(t: BriefTarget, w: number, h: number): Ranked[] {
  const out: Ranked[] = [];
  for (const d of ALL) {
    const v = variablesFor(d.fileKey, w, h);
    if (!v) continue;
    const { score: s, reasons } = score(t, v);
    out.push({ fileKey: d.fileKey, campaign: d.campaign, campaignType: d.type, score: s, reasons, vars: v });
  }
  return out.sort((a, b) => b.score - a.score || a.campaign.localeCompare(b.campaign));
}

/** The nearest reference, or null when nothing in the corpus answers the format. */
export const nearest = (t: BriefTarget, w: number, h: number): Ranked | null => rank(t, w, h)[0] ?? null;

// --- variation, as movement in variable space -------------------------------

/** Observed range of a numeric variable across the corpus at this format, so a
 *  variant's bounds come from what has shipped rather than from a literal. */
export function corpusSpread(key: keyof ReferenceVariables, w: number, h: number):
  { min: number; max: number; values: number[] } | null {
  const values: number[] = [];
  for (const d of ALL) {
    const v = variablesFor(d.fileKey, w, h);
    const n = v ? v[key] : undefined;
    if (typeof n === 'number' && isFinite(n)) values.push(n);
  }
  if (!values.length) return null;
  return { min: Math.min(...values), max: Math.max(...values), values };
}

/** Distinct observed values of a numeric variable, for a clustered axis. */
export function corpusClusters(key: keyof ReferenceVariables, w: number, h: number): number[] {
  const sp = corpusSpread(key, w, h);
  if (!sp) return [];
  return [...new Set(sp.values.map(v => r3(v)))].sort((a, b) => a - b);
}

/** `count` variants of one reference's variables.
 *
 *  Variant 0 is the reference unmoved — the grounded truth. Each later variant
 *  moves along the declared axes, and must differ from its siblings on at
 *  least two of them, which is the authored rule.
 */
export function variantsOf(base: ReferenceVariables, count: number, w: number, h: number):
  { vars: ReferenceVariables; moved: string[] }[] {
  const out: { vars: ReferenceVariables; moved: string[] }[] = [{ vars: { ...base }, moved: [] }];
  const numeric = AXES.axes.filter(a => a.kind === 'number' || a.kind === 'integer');
  const choices = AXES.axes.filter(a => a.kind === 'choice');
  const clustered = AXES.axes.filter(a => a.kind === 'cluster');

  for (let i = 1; i < count; i++) {
    const vars: ReferenceVariables = { ...base };
    const moved: string[] = [];
    // Numeric axes move in alternating directions by variant, so variant 1 and
    // variant 2 sit on opposite sides of the reference rather than drifting the
    // same way and reading as one gradual change.
    const dir = i % 2 === 1 ? 1 : -1;
    for (const a of numeric) {
      const key = a.variable as keyof ReferenceVariables;
      const sp = corpusSpread(key, w, h);
      const cur = base[key];
      if (!sp || typeof cur !== 'number') continue;
      const span = sp.max - sp.min;
      if (span <= 0) continue;
      const step = span * (a.move ?? 0.25) * dir * Math.ceil(i / 2);
      let next = cur + (a.kind === 'integer' ? Math.sign(step) * Math.min(1, Math.abs(step)) : step);
      if (a.clampToCorpus) next = Math.max(sp.min, Math.min(sp.max, next));
      if (a.kind === 'integer') next = Math.round(next);
      if (next !== cur) {
        (vars[key] as number) = r3(next);
        moved.push(a.variable);
      }
    }
    for (const a of choices) {
      const key = a.variable as keyof ReferenceVariables;
      const opts = a.options ?? [];
      const at = opts.indexOf(String(base[key]));
      if (opts.length < 2) continue;
      const pick = opts[(Math.max(0, at) + i) % opts.length];
      if (pick !== base[key]) { (vars[key] as unknown as string) = pick; moved.push(a.variable); }
    }
    for (const a of clustered) {
      const key = a.variable as keyof ReferenceVariables;
      const cl = corpusClusters(key, w, h);
      if (cl.length < 2) continue;
      const at = cl.indexOf(base[key] as number);
      const pick = cl[(Math.max(0, at) + i) % cl.length];
      if (pick !== base[key]) { (vars[key] as number) = pick; moved.push(a.variable); }
    }
    out.push({ vars, moved });
  }
  return out;
}

export const variationRule = AXES.rule;
export const frozenVariables = AXES.frozen.map(f => f.variable);
