/** Builds the composition library.
 *
 *  A composition is one way a published campaign laid out one format. It is not
 *  authored and it is not a blend: every composition here was measured off an
 *  asset that shipped, and carries the node it was measured from.
 *
 *  This replaces authoring templates by hand. Two published boards of the same
 *  promotion type disagree on nearly every variable, so a diff between them
 *  yields seventy knobs and no vocabulary. But a single board already contains
 *  three to nine distinct compositions of the same format, repeated across its
 *  assets -- SC26_0060's hero is fifteen assets forming eight compositions, the
 *  top four used three, three, three and two times. Those repeats are the
 *  campaign's own design directions, already approved and already shipped.
 *
 *  So an iteration is a composition, ranked by how often its campaign used it.
 *  Nothing is interpolated, nothing is crossed between campaigns, and every
 *  board on the page can be explained in one line: which campaign, which
 *  format, which of its compositions, and how many times that campaign used it.
 *
 *  Each composition is split into the five modules the renderer draws
 *  independently -- ground, imagery, lockup, device, accent -- so a module that
 *  cannot render says so and the other four still build.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { variablesOfAsset, type ReferenceVariables } from '../src/campaign/variables';
import type { AssetMatch } from '../src/campaign/dissection';
import dissections from '../src/campaign/dissections.json';

/** At most two boards per promotion type, as declared. The compositions come
 *  from these and nowhere else, so the set a brief draws on is nameable. */
const BOARDS: Record<string, string[]> = {
  'bump': ['6Bw7kac1iMSRaZLlNnPCeZ', 'EB6Jt7yWrWT3mY3NfxpDe0'],
  'flash-sale': ['pGBW5tUUjZEXtvBbAeH2qm', 'VdmoALUj2YfzfYRuBOJO61'],
  'named-sale': ['gOhu9frAjOIQhkTU2sKFKW', 'cUrNT2nmxaSzaxT2vj6qKP'],
  'spend-save': ['Jn8joxu9tIPcP0X4E8Awd9', 'xvbD9zpsBdJdPdLBNJjTwv'],
};

/** How many iterations a format may offer. Four is the ceiling the brief asks
 *  for; a format whose campaigns published fewer offers fewer, because inventing
 *  a fifth is the thing this file exists to stop. */
const MAX_ITERATIONS = 4;

/** The asset types a brief actually asks to be built.
 *
 *  A dissected board also holds its own working material -- copy specification
 *  blocks, the cover sheet, logo strips, screenshots of the live site. Those are
 *  real assets and correctly dissected, but nobody requests one, so carrying
 *  them here would offer compositions for formats that are never built. */
const DELIVERABLE = new Set([
  'hero-desktop', 'hero-mobile',
  'paid-social-1x1', 'paid-social-4x5', 'paid-social-9x16',
  'cplp-tile', 'gt', 'cb', 'compact-mobile',
  'text-banner', 'text-banner-mobile', 'text-link',
  'email-hero', 'email-body',
  'plp-badging-mock', 'pdp-badging-mock',
]);

type Rect = [number, number, number, number];
type Asset = {
  type: string; nodeId: string; size: [number, number];
  ground?: { role: string; fill?: string | null } | null;
  elements?: { role: string; rect: Rect; radius?: number | null }[];
  copy?: { rect: Rect; capHeight?: number } | null;
  signature?: boolean;
};
type Board = { campaign: string; fileKey: string; type: string; direction: unknown; assets: Asset[] };
const corpus = dissections as unknown as Board[];

/** The five modules a frame is drawn from. Each reads one slice of the measured
 *  vector and nothing else, which is what makes them independently renderable
 *  and independently testable. */
type Composition = {
  id: string;
  campaignType: string; format: string; size: [number, number];
  /** The shape this composition was measured at. A consumer must not apply it
   *  to a frame of a very different shape: the rectangles are fractions, so a
   *  page-tall capture replayed into a hero puts everything in the top eighth. */
  aspect: number;
  rank: number;
  source: { campaign: string; fileKey: string; nodeId: string; usedTimes: number; ofAssets: number };
  /** One sentence a designer can read off the frame. */
  explains: string;
  archetype: string;
  modules: {
    ground: { role: string; fill: string | null };
    imagery: { count: number; bleed: boolean; coverage: number; radiusK: number; rects: Rect[] };
    lockup: { rect: Rect; align: string; capHeight: number; register: string; offerLines: number; tone: string; rotation: number };
    device: { kind: string; renders: string; onThisAsset: boolean };
    accent: { hue: string | null; roles: string[] };
  };
};

/** What makes two assets the same composition.
 *
 *  Deliberately coarse: the ground, how many photographs, which ninth of the
 *  frame the copy block sits in, its alignment, and the band its cap height
 *  falls in. Two assets agreeing on all five were laid out the same way, and
 *  their remaining differences are the campaign's own content -- a longer offer,
 *  a different photograph. Keying on exact rectangles instead would make every
 *  asset its own composition and the ranking meaningless. */
/** Shape band. Two assets the classifier calls the same type can be utterly
 *  different shapes -- SC26_0060 holds hero-mobile assets at 375x680 and at
 *  375x5435, the second being a full-page scroll capture. Pooling those as one
 *  composition would average a page into a hero. Banding by aspect keeps them
 *  apart without needing to know which one is "right". */
const shapeBand = (size: [number, number]) =>
  Math.round(Math.log2(size[0] / size[1]) * 2) / 2;

function signature(v: ReferenceVariables, size: [number, number]): string {
  const cell = v.copyW > 0
    ? `${Math.min(2, Math.floor((v.copyX + v.copyW / 2) * 3))}${Math.min(2, Math.floor((v.copyY + v.copyH / 2) * 3))}`
    : 'none';
  const cap = v.capHeight > 0.20 ? 'xl' : v.capHeight > 0.12 ? 'l'
    : v.capHeight > 0.06 ? 'm' : v.capHeight > 0 ? 's' : 'none';
  return [shapeBand(size), v.groundRole, v.photoCount, cell, v.align, cap].join('|');
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/** Whether a measured asset can carry a campaign, and if not, why.
 *
 *  A dissection measures whatever copy it finds. On most assets that is the
 *  offer lockup, which is what a composition needs; on some it is a legal line,
 *  a body paragraph or a caption. Grounding on one of those sets the offer at
 *  two per cent of the frame and places it wherever the caption sat, which is
 *  most of what "text all over the place" has been.
 *
 *  The dissection already states which it measured, in `register`, so the gate
 *  reads that judgement rather than guessing from the number.
 */
function rejects(v: ReferenceVariables): string | null {
  if (v.copyW <= 0 || v.copyH <= 0)
    return 'no copy block — nothing can carry the offer';
  if (v.capHeight > 1)
    return 'ink taller than its own frame — a specification block, not artwork';
  if (v.capHeight <= 0)
    return 'copy block measured but no cap height — the offer cannot be scaled to it';
  // Fractions outside the frame mean the measurement did not belong to this
  // asset. plp-badging-mock measures [0.064, -0.267, 1.803, 3.968]: a block
  // nearly twice the frame wide, starting above its top edge.
  const [x, y, w, h] = [v.copyX, v.copyY, v.copyW, v.copyH];
  if (x < -0.02 || y < -0.02 || x + w > 1.02 || y + h > 1.02)
    return `copy block falls outside the frame (${[x, y, w, h].map(n => Math.round(n * 1000) / 1000).join(', ')})`;
  if (v.register !== 'display')
    return `copy measured as ${v.register} type, so it is body copy rather than the offer lockup`;
  return null;
}

const skipped: { campaignType: string; format: string; why: string; assets: number }[] = [];
const rejected = new Map<string, Map<string, number>>();
function reject(campaignType: string, format: string, why: string) {
  const k = `${campaignType}/${format}`;
  const m = rejected.get(k) ?? rejected.set(k, new Map()).get(k)!;
  m.set(why, (m.get(why) ?? 0) + 1);
}

function compositionsFor(campaignType: string, fileKeys: string[]): Composition[] {
  const boards = fileKeys.map(k => corpus.find(c => c.fileKey === k)).filter(Boolean) as Board[];
  const formats = [...new Set(boards.flatMap(b => b.assets.map(a => a.type)))]
    .filter(t => DELIVERABLE.has(t));
  const out: Composition[] = [];

  for (const format of formats.sort()) {
    const pool: { v: ReferenceVariables; asset: Asset; board: Board }[] = [];
    for (const board of boards) for (const asset of board.assets) {
      if (asset.type !== format) continue;
      const match = { campaign: board.campaign, campaignType: board.type, asset,
        direction: board.direction, matchedBy: 'type' } as unknown as AssetMatch;
      const v = variablesOfAsset(match, asset.size[0], asset.size[1]);
      const bad = rejects(v);
      if (bad) { reject(campaignType, format, bad); continue; }
      pool.push({ v, asset, board });
    }
    const total = boards.reduce((n, b) => n + b.assets.filter(a => a.type === format).length, 0);
    if (!pool.length) {
      if (total) skipped.push({ campaignType, format, assets: total,
        why: [...(rejected.get(`${campaignType}/${format}`) ?? new Map())]
          .sort((a, b) => b[1] - a[1]).map(([w, n]) => `${n}x ${w}`).join('; ')
          || 'no assets of this format' });
      continue;
    }

    const groups = new Map<string, typeof pool>();
    for (const row of pool) {
      const k = signature(row.v, row.asset.size);
      (groups.get(k) ?? groups.set(k, []).get(k)!).push(row);
    }
    const ranked = [...groups.values()].sort((a, b) => b.length - a.length);

    ranked.slice(0, MAX_ITERATIONS).forEach((group, i) => {
      // The representative is the asset closest to its group's median copy
      // block, so the composition carries a real nodeId somebody can open
      // rather than an average of several that exists nowhere.
      const mx = median(group.map(r => r.v.copyX)), my = median(group.map(r => r.v.copyY));
      const rep = group.slice().sort((a, b) =>
        (Math.abs(a.v.copyX - mx) + Math.abs(a.v.copyY - my))
        - (Math.abs(b.v.copyX - mx) + Math.abs(b.v.copyY - my)))[0];
      const v = rep.v;
      out.push({
        id: `${campaignType}/${format}/${i + 1}`,
        campaignType, format, size: rep.asset.size,
        aspect: Math.round((rep.asset.size[0] / rep.asset.size[1]) * 1000) / 1000,
        rank: i + 1,
        source: { campaign: rep.board.campaign, fileKey: rep.board.fileKey,
          nodeId: rep.asset.nodeId, usedTimes: group.length, ofAssets: total },
        explains: `${rep.board.campaign} · ${format} · composition ${i + 1} of `
          + `${Math.min(ranked.length, MAX_ITERATIONS)} · that campaign used it `
          + `${group.length} time${group.length === 1 ? '' : 's'}`,
        archetype: v.archetype,
        modules: {
          ground: { role: v.groundRole, fill: v.groundFill },
          imagery: { count: v.photoCount, bleed: v.bleed, coverage: v.imageryCoverage,
            radiusK: v.photoRadiusK, rects: v.photoRects },
          lockup: { rect: [v.copyX, v.copyY, v.copyW, v.copyH], align: v.align,
            capHeight: v.capHeight, register: v.register, offerLines: v.offerLines,
            tone: v.tone, rotation: v.copyRotation },
          device: { kind: v.device, renders: v.deviceRenders, onThisAsset: v.deviceOnThisAsset },
          accent: { hue: v.accentHue, roles: v.accentRoles },
        },
      });
    });
  }
  return out;
}

const compositions: Composition[] = [];
for (const [type, keys] of Object.entries(BOARDS)) compositions.push(...compositionsFor(type, keys));

const library = {
  schemaVersion: 1,
  status: 'GENERATED by scripts/compositions.mjs from the embedded corpus. Do not hand-edit; re-run it instead.',
  what: 'One entry per way a published campaign laid out one format. An iteration is a composition, ranked by how many times its own campaign used it. Nothing is interpolated and nothing is crossed between campaigns.',
  maxIterations: MAX_ITERATIONS,
  boards: Object.fromEntries(Object.entries(BOARDS).map(([t, ks]) =>
    [t, ks.map(k => corpus.find(c => c.fileKey === k)?.campaign ?? k)])),
  modules: {
    ground: 'What sits behind everything: a photograph bleeding to the frame, a flat or textured field, or the accent colour itself.',
    imagery: 'The photograph rectangles, as fractions of the frame, with the corner radius of the largest as a fraction of its own short side.',
    lockup: 'Where the copy block sits and how big the offer is set. The ONLY source of a copy box in the system.',
    device: 'The campaign signature. Named as an identity, never a flag: a variant may omit it, never substitute another.',
    accent: 'The campaign colour and which roles carry it. The hue itself comes from the brief; this says where it goes.',
  },
  rejectedBy: Object.fromEntries([...rejected].map(([k, m]) => [k, Object.fromEntries(m)])),
  skipped,
  compositions,
};

mkdirSync('src/design', { recursive: true });
writeFileSync('src/design/compositions.json', JSON.stringify(library, null, 1) + '\n');

// --- summary -----------------------------------------------------------------
const byType = new Map<string, Composition[]>();
for (const c of compositions) (byType.get(c.campaignType) ?? byType.set(c.campaignType, []).get(c.campaignType)!).push(c);
console.log('Composition library\n');
for (const [type, cs] of byType) {
  const fmts = [...new Set(cs.map(c => c.format))];
  console.log(`${type}  —  ${library.boards[type].join('  +  ')}`);
  console.log(`${''.padEnd(2)}${cs.length} compositions across ${fmts.length} formats`);
  for (const f of fmts) {
    const rows = cs.filter(c => c.format === f);
    console.log(`${''.padEnd(4)}${f.padEnd(20)} ${rows.length} iteration${rows.length === 1 ? ' ' : 's'}`
      + `  ${rows.map(r => `#${r.rank}(${r.source.usedTimes}x ${r.archetype})`).join('  ')}`);
  }
  console.log('');
}
if (skipped.length) {
  console.log('Formats left with no usable composition:');
  for (const s of skipped) console.log(`  ${s.campaignType}/${s.format} (${s.assets} assets) — ${s.why}`);
  console.log('');
}
const totalRejected = [...rejected.values()].reduce((n, m) => n + [...m.values()].reduce((a, b) => a + b, 0), 0);
console.log(`${totalRejected} assets rejected as unable to carry an offer.`);
console.log(`\nWrote src/design/compositions.json — ${compositions.length} compositions`);
