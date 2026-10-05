/** The two-board study.
 *
 *  For each promotion type this reads the TWO declared reference boards out of
 *  the embedded corpus and asks one question per design variable: do these two
 *  published boards agree?
 *
 *    agree    -> the variable is FIXED. It belongs in the template.
 *    disagree -> the variable is a VARIATION CANDIDATE, pending approval.
 *
 *  Nothing here decides what may vary. It reports what two boards that shipped
 *  actually did, and the approval column is left empty on purpose: a candidate
 *  becomes a live variation only once a designer marks it so.
 *
 *  Reads the bundled dissections only. No Figma, no network, no token.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { variablesFor, type ReferenceVariables } from '../src/campaign/variables';
import { findAsset } from '../src/campaign/dissection';
import dissections from '../src/campaign/dissections.json';

// --- what counts as "the same decision" -------------------------------------
// A tolerance is a design judgement, so it is declared once, here, with its
// reason, rather than appearing as a literal inside a comparison.
const TOLERANCE = {
  rect: { value: 0.02, why: 'Two per cent of the frame. Below this the two boards placed the block in the same position and the difference is measurement noise, not a decision.' },
  capHeight: { value: 0.01, why: 'Offer scale is the loudest variable on the board, so it is held to a tighter tolerance than position.' },
  radius: { value: 0.005, why: 'Corner radius is trimodal in the corpus; anything finer than this is the same cluster.' },
  coverage: { value: 0.05, why: 'Union imagery coverage is sampled on a 48x48 raster, so it carries about one per cent of quantisation on its own.' },
} as const;

// --- the two boards per promotion type --------------------------------------
// Chosen by the pair that shares the most formats, because a diff needs two
// samples: a format only one board carries cannot say what may vary. The
// declared order in type-affinity.json breaks ties.
const BOARDS: Record<string, [string, string]> = {
  'bump': ['6Bw7kac1iMSRaZLlNnPCeZ', 'EB6Jt7yWrWT3mY3NfxpDe0'],          // SC26_0060 + SC26_0058
  'flash-sale': ['pGBW5tUUjZEXtvBbAeH2qm', 'VdmoALUj2YfzfYRuBOJO61'],    // SC26_0055 + SC26_0047
  'named-sale': ['gOhu9frAjOIQhkTU2sKFKW', 'cUrNT2nmxaSzaxT2vj6qKP'],    // SC26_0027 + SC26_0054
  'spend-save': ['Jn8joxu9tIPcP0X4E8Awd9', 'xvbD9zpsBdJdPdLBNJjTwv'],    // SC26_0015 + SC26_0025
};

// --- the formats the planner actually asks for ------------------------------
// Taken from the size table in planner.ts so the study covers the deliverables
// and nothing else.
const FORMATS: { id: string; label: string; size: [number, number] }[] = [
  { id: 'hero-desktop', label: 'HP Hero desktop', size: [1440, 920] },
  { id: 'hero-mobile', label: 'HP Hero mobile', size: [375, 680] },
  { id: 'gt-desktop', label: 'Global Text desktop', size: [1414, 164] },
  { id: 'gt-mobile', label: 'Global Text mobile', size: [375, 144] },
  { id: 'cb-desktop', label: 'Content Banner desktop', size: [1414, 239] },
  { id: 'cb-mobile', label: 'Content Banner mobile', size: [375, 200] },
  { id: 'cplp-desktop', label: 'CPLP tile desktop', size: [1440, 480] },
  { id: 'cplp-mobile', label: 'CPLP tile mobile', size: [375, 160] },
  { id: 'plp-badge', label: 'PLP badge', size: [364, 100] },
  { id: 'pdp-badge', label: 'PDP badge', size: [632, 108] },
  { id: 'badge-mobile', label: 'Badge mobile', size: [375, 96] },
  { id: 'social-square', label: 'Paid social square', size: [1080, 1080] },
  { id: 'social-portrait', label: 'Paid social 4:5', size: [1080, 1350] },
  { id: 'social-story', label: 'Paid social story 9:16', size: [1080, 1920] },
];

// --- which variables belong to which of the four headings -------------------
// The headings are the four things that may change. A variable outside them is
// structural and is reported as fixed context, never as a candidate.
type Group = 'colour' | 'textPlacement' | 'image' | 'graphics' | 'structure';
type Kind = 'rect' | 'capHeight' | 'radius' | 'coverage' | 'exact' | 'count';

/** Variables marked `drives` decide the composition archetype, per the rules in
 *  variable-axes.json. They can be read, and they can differ between two boards,
 *  but they may never be crossed: taking one board's ground role into the
 *  other's layout puts a cream field behind type that was drawn to reverse out
 *  of a photograph. Those two boards are two templates, not two variations. */
const VARIABLES: { key: keyof ReferenceVariables; group: Group; kind: Kind; label: string; drives?: true }[] = [
  { key: 'groundRole', group: 'colour', kind: 'exact', label: 'Ground role', drives: true },
  { key: 'groundFill', group: 'colour', kind: 'exact', label: 'Ground fill' },
  { key: 'accentHue', group: 'colour', kind: 'exact', label: 'Accent hue' },
  { key: 'accentRoles', group: 'colour', kind: 'exact', label: 'Accent carried by' },
  { key: 'tone', group: 'colour', kind: 'exact', label: 'Type tone' },

  { key: 'copyX', group: 'textPlacement', kind: 'rect', label: 'Copy block x' },
  { key: 'copyY', group: 'textPlacement', kind: 'rect', label: 'Copy block y' },
  { key: 'copyW', group: 'textPlacement', kind: 'rect', label: 'Copy block width' },
  { key: 'copyH', group: 'textPlacement', kind: 'rect', label: 'Copy block height' },
  { key: 'align', group: 'textPlacement', kind: 'exact', label: 'Alignment' },
  { key: 'capHeight', group: 'textPlacement', kind: 'capHeight', label: 'Offer cap height' },
  { key: 'offerLines', group: 'textPlacement', kind: 'count', label: 'Offer lines' },
  { key: 'register', group: 'textPlacement', kind: 'exact', label: 'Type register' },
  { key: 'copyRotation', group: 'textPlacement', kind: 'count', label: 'Copy rotation' },

  { key: 'imageryCoverage', group: 'image', kind: 'coverage', label: 'Imagery coverage' },
  { key: 'photoCount', group: 'image', kind: 'count', label: 'Photograph count', drives: true },
  { key: 'bleed', group: 'image', kind: 'exact', label: 'Full-bleed photograph', drives: true },
  { key: 'photoRadiusK', group: 'image', kind: 'radius', label: 'Photo corner radius' },

  { key: 'device', group: 'graphics', kind: 'exact', label: 'Signature device', drives: true },
  { key: 'deviceRenders', group: 'graphics', kind: 'exact', label: 'Device renders as' },
  { key: 'deviceOnThisAsset', group: 'graphics', kind: 'exact', label: 'Device on this asset' },
  { key: 'accentFieldWidest', group: 'graphics', kind: 'rect', label: 'Widest accent field', drives: true },

  { key: 'archetype', group: 'structure', kind: 'exact', label: 'Composition archetype' },
];

const GROUP_LABEL: Record<Group, string> = {
  colour: 'Colour',
  textPlacement: 'Text placement',
  image: 'Image',
  graphics: 'Graphics',
  structure: 'Structure (not a variation heading)',
};

// --- comparison --------------------------------------------------------------
const show = (v: unknown): string =>
  v === null || v === undefined ? '—'
  : Array.isArray(v) ? (v.length ? v.join(', ') : '—')
  : typeof v === 'number' ? String(Math.round(v * 1000) / 1000)
  : String(v);

function same(kind: Kind, a: unknown, b: unknown): { equal: boolean; delta: number | null } {
  if (Array.isArray(a) || Array.isArray(b)) {
    const x = Array.isArray(a) ? [...a].sort() : [], y = Array.isArray(b) ? [...b].sort() : [];
    return { equal: JSON.stringify(x) === JSON.stringify(y), delta: null };
  }
  if (typeof a === 'number' && typeof b === 'number') {
    const delta = Math.round(Math.abs(a - b) * 1000) / 1000;
    const tol = kind === 'capHeight' ? TOLERANCE.capHeight.value
      : kind === 'radius' ? TOLERANCE.radius.value
      : kind === 'coverage' ? TOLERANCE.coverage.value
      : kind === 'count' ? 0
      : TOLERANCE.rect.value;
    return { equal: Math.abs(a - b) <= tol, delta };
  }
  return { equal: a === b, delta: null };
}

type Candidate = {
  group: Group; variable: string; label: string;
  a: string; b: string; delta: number | null;
  /** True when this variable decides the composition archetype, so it may be
   *  reported but never crossed between the two boards. */
  drives: boolean;
  /** Left null on purpose. A candidate is not a variation until it is approved. */
  approved: null; why: string;
};
type BoardSample = {
  campaign: string;
  /** Why this board's answer is or is not evidence for this format. */
  evidence: 'sample' | 'wrong-shape' | 'substituted' | 'unclassified' | 'none';
  assetType: string | null; assetSize: [number, number] | null;
  assetsOfThisType: number; matchedBy: string | null; reason?: string;
};
type FormatStudy = {
  format: string; label: string; size: [number, number];
  status: 'diffable' | 'one-board-only' | 'absent';
  note?: string;
  boards: BoardSample[];
  fixed: Record<string, string>;
  candidates: Candidate[];
  /** Whether the two boards compose this format the same way. When they do not,
   *  they are two templates for this format, not two variations of one. */
  sameArchetype?: boolean;
  archetypes?: [string, string] | null;
};

const corpus = dissections as unknown as { fileKey: string; campaign: string; assets: { type: string }[] }[];
const campaignOf = (k: string) => corpus.find(c => c.fileKey === k)?.campaign ?? k;

/** How far two shapes may differ before the match stops being evidence.
 *
 *  findAsset answers every request, by design: a build must render. But a
 *  375x5435 full-page capture answering a 375x680 hero, or a 378x68 strip
 *  answering a 375x200 banner, is not the same placement. Its fractional
 *  rectangles mean something else entirely, so reading it as "what this format
 *  does" would put a measurement into the study that no board ever made.
 */
const SHAPE_FACTOR = { value: 1.35, why: 'The ratio between the matched asset\'s aspect and the requested frame\'s. Beyond this the two are different placements however the type classifier names them.' };

/** Whether a board's answer for this format counts as evidence, and if not, why. */
function sampleOf(fileKey: string, f: typeof FORMATS[number]): BoardSample {
  const campaign = campaignOf(fileKey);
  const m = findAsset(fileKey, f.size[0], f.size[1]);
  const d = corpus.find(c => c.fileKey === fileKey);
  if (!m || !d) return { campaign, evidence: 'none', assetType: null, assetSize: null, assetsOfThisType: 0, matchedBy: null,
    reason: 'No asset in this board answers the request at all.' };
  const size = m.asset.size as [number, number];
  const base = { campaign, assetType: m.asset.type, assetSize: size,
    assetsOfThisType: d.assets.filter(a => a.type === m.asset.type).length, matchedBy: m.matchedBy };
  // An unclassified fragment carries a size and nothing else. It is what the
  // aspect fallback reaches for when the classifier has no entry for a format.
  if (/^measured-/.test(m.asset.type)) return { ...base, evidence: 'unclassified',
    reason: `assetTypeForSize has no entry for ${f.size[0]}x${f.size[1]}, so this fell back to an unclassified fragment.` };
  // related and aspect are substitutions. They keep a build rendering; they are
  // not a statement about this format.
  if (m.matchedBy !== 'type') return { ...base, evidence: 'substituted',
    reason: `Answered by a ${m.asset.type} (matched by ${m.matchedBy}), which is a substitution, not this format.` };
  const want = f.size[0] / f.size[1], got = size[0] / size[1];
  const factor = Math.max(want / got, got / want);
  if (factor > SHAPE_FACTOR.value) return { ...base, evidence: 'wrong-shape',
    reason: `Classified ${m.asset.type} but measures ${size[0]}x${size[1]} — ${Math.round(factor * 100) / 100}x off the requested shape.` };
  return { ...base, evidence: 'sample' };
}

function studyFormat(keys: [string, string], f: typeof FORMATS[number]): FormatStudy {
  const [ka, kb] = keys;
  const boards = [sampleOf(ka, f), sampleOf(kb, f)];
  const okA = boards[0].evidence === 'sample', okB = boards[1].evidence === 'sample';

  if (!okA && !okB) return {
    format: f.id, label: f.label, size: f.size, status: 'absent', boards, fixed: {}, candidates: [],
    note: `Neither board gives evidence for a ${f.label}. ${boards.map(b => `${b.campaign}: ${b.reason}`).join(' ')}`,
  };
  if (!okA || !okB) {
    const key = okA ? ka : kb, other = okA ? boards[1] : boards[0];
    const v = variablesFor(key, f.size[0], f.size[1]);
    const fixed: Record<string, string> = {};
    if (v) for (const def of VARIABLES) fixed[def.key] = show(v[def.key]);
    return {
      format: f.id, label: f.label, size: f.size, status: 'one-board-only', boards, fixed, candidates: [],
      note: `Only ${campaignOf(key)} gives evidence here. ${other.campaign}: ${other.reason} `
        + 'With one sample there is nothing to diff, so this format proposes no variation.',
    };
  }

  const va = variablesFor(ka, f.size[0], f.size[1]);
  const vb = variablesFor(kb, f.size[0], f.size[1]);
  const fixed: Record<string, string> = {}, candidates: Candidate[] = [];
  if (va && vb) for (const def of VARIABLES) {
    const a = va[def.key], b = vb[def.key];
    const { equal, delta } = same(def.kind, a, b);
    if (equal) { fixed[def.key] = show(a); continue; }
    if (def.group === 'structure') { fixed[def.key] = `${show(a)} / ${show(b)} — DISAGREE`; continue; }
    candidates.push({ group: def.group, variable: def.key, label: def.label,
      a: show(a), b: show(b), delta, drives: !!def.drives, approved: null, why: '' });
  }
  return { format: f.id, label: f.label, size: f.size, status: 'diffable', boards, fixed, candidates,
    sameArchetype: va && vb ? va.archetype === vb.archetype : false,
    archetypes: va && vb ? [va.archetype, vb.archetype] as [string, string] : null };
}

// --- run ---------------------------------------------------------------------
const study = {
  schemaVersion: 1,
  status: 'GENERATED, PENDING APPROVAL. Every candidate carries approved:null. A candidate becomes a live variation only when that is set to true and a reason is written in `why`. Nothing in the renderer reads this file until stage 2.',
  how: 'For each promotion type, the two declared reference boards are read out of the embedded corpus and compared variable by variable. Agreement means the variable is fixed and belongs in the template; disagreement means it is a candidate for variation.',
  boardChoice: 'The pair that shares the most formats, because a diff needs two samples. Declared order in type-affinity.json breaks ties.',
  tolerance: TOLERANCE,
  shapeFactor: SHAPE_FACTOR,
  formats: FORMATS,
  types: {} as Record<string, { boards: string[]; formats: FormatStudy[] }>,
};

for (const [type, keys] of Object.entries(BOARDS))
  study.types[type] = {
    boards: keys.map(campaignOf),
    formats: FORMATS.map(f => studyFormat(keys, f)),
  };

// --- roll the raw diff up into a vocabulary ---------------------------------
/** A raw diff is evidence, not a vocabulary. Two published campaigns disagree on
 *  almost every variable, and reporting seventy differences as seventy knobs is
 *  how the renderer ended up with fourteen axes nobody could predict.
 *
 *  So the diff is rolled up to the four headings that may change. A heading that
 *  differs anywhere becomes ONE decision with exactly TWO options -- board A's
 *  and board B's, each of which shipped. A heading the two boards agree on
 *  everywhere is fixed and offers no choice.
 *
 *  Iterations are then combinations of those options. Nothing is interpolated
 *  and nothing is invented: every value in every iteration is one a published
 *  board used.
 */
const HEADINGS: Group[] = ['colour', 'textPlacement', 'image', 'graphics'];

type Vocabulary = {
  heading: Group; label: string;
  /** Headings whose differing variables can be taken from either board without
   *  changing the composition. These are the knobs. */
  crossable: string[];
  /** Headings whose differing variables decide the composition. Reported, never
   *  crossed. */
  driving: string[];
  varies: boolean;
  differsIn: string[];
  options: { id: 'A' | 'B'; board: string }[];
};

function vocabularyFor(type: string): {
  headings: Vocabulary[];
  iterations: { parts: Record<string, 'A' | 'B'>; reads: string }[];
  split: { sameArchetype: string[]; differentArchetype: string[] };
} {
  const body = study.types[type];
  const diffable = body.formats.filter(f => f.status === 'diffable');
  const headings: Vocabulary[] = HEADINGS.map(h => {
    const rows = diffable.flatMap(f => f.candidates.filter(c => c.group === h));
    const crossable = [...new Set(rows.filter(c => !c.drives).map(c => c.label))];
    const driving = [...new Set(rows.filter(c => c.drives).map(c => c.label))];
    const differsIn = diffable.filter(f => f.candidates.some(c => c.group === h)).map(f => f.label);
    return { heading: h, label: GROUP_LABEL[h], crossable, driving,
      varies: crossable.length > 0, differsIn,
      options: crossable.length ? [{ id: 'A' as const, board: body.boards[0] }, { id: 'B' as const, board: body.boards[1] }] : [] };
  });
  const split = {
    sameArchetype: diffable.filter(f => f.sameArchetype).map(f => f.label),
    differentArchetype: diffable.filter(f => !f.sameArchetype).map(f => f.label),
  };
  const free = headings.filter(h => h.varies).map(h => h.heading);
  const all = (v: 'A' | 'B') => Object.fromEntries(HEADINGS.map(h => [h, v])) as Record<string, 'A' | 'B'>;
  // Iterations 1 and 2 are the two boards as published, so a composition that
  // shipped is always on the page -- and where the two boards compose the format
  // differently, these two ARE the whole answer, because crossing is refused.
  const iterations: { parts: Record<string, 'A' | 'B'>; reads: string }[] = [
    { parts: all('A'), reads: body.boards[0] + ' as published' },
    { parts: all('B'), reads: body.boards[1] + ' as published' },
  ];
  // Each further iteration moves ONE heading, and only its crossable variables.
  // Moving several at once produces a board that differs from its sibling in
  // every respect, which reads as a different campaign rather than a variation.
  for (const h of free.slice(0, 2)) {
    if (iterations.length >= 4) break;
    iterations.push({ parts: { ...all('A'), [h]: 'B' },
      reads: body.boards[0] + ' with ' + body.boards[1] + '\u2019s ' + GROUP_LABEL[h].toLowerCase() });
  }
  return { headings, iterations: iterations.slice(0, 4), split };
}

const vocab: Record<string, ReturnType<typeof vocabularyFor>> = {};
for (const type of Object.keys(BOARDS)) vocab[type] = vocabularyFor(type);
(study as Record<string, unknown>).vocabulary = vocab;

mkdirSync('src/design', { recursive: true });
mkdirSync('docs', { recursive: true });
writeFileSync('src/design/study.json', JSON.stringify(study, null, 1) + '\n');

// --- the document ------------------------------------------------------------
const L: string[] = [];
L.push('# Two-board variation study');
L.push('');
L.push('Generated by `scripts/study.mjs` from the embedded corpus. No Figma, no network.');
L.push('');
L.push('For each promotion type, the two declared reference boards are compared variable by');
L.push('variable, for every format **both** of them carry.');
L.push('');
L.push('- **Agree** → the variable is FIXED. It belongs in the template.');
L.push('- **Disagree** → the variable is a VARIATION CANDIDATE, pending your approval.');
L.push('');
L.push('Nothing here decides what may vary. Mark the candidates you approve, and only those');
L.push('become live variations in stage 2.');
L.push('');
L.push('## Tolerances');
L.push('');
L.push('What counts as "the same decision" rather than measurement noise:');
L.push('');
L.push('| Measure | Tolerance | Why |');
L.push('|---|---|---|');
for (const [k, v] of Object.entries(TOLERANCE)) L.push(`| ${k} | ${v.value} | ${v.why} |`);
L.push('');

// --- what the corpus can and cannot answer ----------------------------------
// Written first, because it bounds everything below it. findAsset answers every
// request by design so a build always renders; this says which of those answers
// are a real measurement of the format asked for.
L.push('---');
L.push('');
L.push('## What the corpus can actually answer');
L.push('');
L.push('`findAsset` answers every request — a build must render. This table says which of those');
L.push('answers is a genuine measurement of the format asked for, and which is a substitution.');
L.push('');
L.push(`A match is only evidence when the asset's shape is within **${SHAPE_FACTOR.value}×** of the`);
L.push('requested frame. ' + SHAPE_FACTOR.why);
L.push('');
L.push('| Format | ' + Object.keys(BOARDS).join(' | ') + ' |');
L.push('|---|' + Object.keys(BOARDS).map(() => '---').join('|') + '|');
const MARK: Record<string, string> = { sample: '●', 'wrong-shape': '△ shape', substituted: '△ sub', unclassified: '✗ unclassified', none: '✗' };
for (const f of FORMATS) {
  const cells = Object.keys(BOARDS).map(t => {
    const fs = study.types[t].formats.find(x => x.format === f.id)!;
    return fs.boards.map(b => MARK[b.evidence]).join(' ');
  });
  L.push(`| ${f.label} ${f.size[0]}×${f.size[1]} | ${cells.join(' | ')} |`);
}
L.push('');
L.push('`●` evidence · `△` an answer that is not this format · `✗` nothing usable. Two marks per');
L.push('cell, one per board. **A format needs `● ●` before anything can be said to vary in it.**');
L.push('');

const gaps = new Set<string>();
for (const t of Object.keys(BOARDS)) for (const fs of study.types[t].formats)
  for (const b of fs.boards) if (b.evidence === 'unclassified' || b.evidence === 'wrong-shape')
    gaps.add(`- **${fs.label}** ${fs.size[0]}×${fs.size[1]} — ${b.reason}`);
if (gaps.size) {
  L.push('### Gaps this exposes in `assetTypeForSize`');
  L.push('');
  L.push('These are not corpus gaps. The assets exist; the size classifier in');
  L.push('`src/campaign/dissection.ts` has no entry for the requested size, or has one that');
  L.push('reaches an asset of a different shape. Listed so they are fixed deliberately rather');
  L.push('than worked around.');
  L.push('');
  for (const g of [...gaps].sort()) L.push(g);
  L.push('');
}

for (const [type, body] of Object.entries(study.types)) {
  L.push('---');
  L.push('');
  L.push(`# ${type}`);
  L.push('');
  L.push(`Boards: **${body.boards[0]}** and **${body.boards[1]}**`);
  L.push('');
  const diffable = body.formats.filter(f => f.status === 'diffable');
  const single = body.formats.filter(f => f.status === 'one-board-only');
  const absent = body.formats.filter(f => f.status === 'absent');
  L.push(`${diffable.length} of ${FORMATS.length} formats are diffable. `
    + `${single.length} carried by one board only. ${absent.length} carried by neither.`);
  L.push('');

  // The proposed vocabulary comes before the evidence, because it is the thing
  // to approve; the per-format diff below is what it was derived from.
  const v = vocab[type];
  L.push('## Proposed vocabulary — approve this');
  L.push('');
  L.push('A raw diff is evidence, not a vocabulary: two published campaigns disagree on almost');
  L.push('every variable. Rolled up to the four headings, each becomes one decision with two');
  L.push('options \u2014 the two boards\u2019 own values. Nothing is interpolated.');
  L.push('');
  if (v.split.differentArchetype.length) {
    L.push('> **These two boards do not compose every format the same way.**');
    L.push('>');
    L.push('> Same composition, so the headings below can be crossed: '
      + (v.split.sameArchetype.join(', ') || '*none*') + '.');
    L.push('>');
    L.push('> Different composition, so crossing is refused and the two boards stand as two');
    L.push('> separate templates: ' + v.split.differentArchetype.join(', ') + '.');
    L.push('>');
    for (const f of diffable.filter(x => !x.sameArchetype))
      L.push(`> - ${f.label}: ${f.archetypes?.[0]} vs ${f.archetypes?.[1]}`);
    L.push('');
  }
  L.push('| Heading | Crossable \u2014 these are the knobs | Decides the composition \u2014 never crossed | Differs in | Approve? |');
  L.push('|---|---|---|---|---|');
  for (const h of v.headings)
    L.push(`| ${h.label} | ${h.crossable.length ? h.crossable.join(', ') : '\u2014'} `
      + `| ${h.driving.length ? h.driving.join(', ') : '\u2014'} `
      + `| ${h.differsIn.length ? h.differsIn.join(', ') : '\u2014'} | ${h.varies ? '\u2610' : 'n/a'} |`);
  L.push('');
  const freeCount = v.headings.filter(h => h.varies).length;
  if (!freeCount) {
    L.push('**Nothing crossable varies.** Everything the two boards disagree on decides the');
    L.push('composition, so they are two templates and there is no knob between them.');
    L.push('');
  } else {
    L.push(`### Proposed iterations \u2014 ${v.iterations.length}`);
    L.push('');
    L.push('**A** = ' + body.boards[0] + '  \u00b7  **B** = ' + body.boards[1]);
    L.push('');
    L.push('Iterations 1 and 2 are the two boards as published, so a composition that actually');
    L.push('shipped is always on the page. Each further iteration moves exactly ONE heading, and');
    L.push('only its crossable variables \u2014 moving several at once produces a board that differs');
    L.push('from its sibling in every respect, which reads as a different campaign rather than a');
    L.push('variation of this one.');
    L.push('');
    L.push('| Iteration | ' + HEADINGS.map(h => GROUP_LABEL[h]).join(' | ') + ' | Reads as | Approve? |');
    L.push('|---|' + HEADINGS.map(() => '---').join('|') + '|---|---|');
    v.iterations.forEach((it, i) => {
      const cells = HEADINGS.map(h => {
        const hv = v.headings.find(x => x.heading === h)!;
        return hv.varies ? it.parts[h] : 'fixed';
      });
      L.push(`| ${i + 1} | ${cells.join(' | ')} | ${it.reads} | \u2610 |`);
    });
    L.push('');
  }

  for (const f of diffable) {
    L.push(`## ${f.label} · ${f.size[0]}×${f.size[1]}`);
    L.push('');
    L.push(`Sample: ${f.boards.map(b => `${b.campaign} — ${b.assetType} ${b.assetSize?.join('×')} (${b.assetsOfThisType} of this type)`).join(' · ')}`);
    L.push('');
    if (!f.candidates.length) {
      L.push('**The two boards agree on every variable.** Nothing varies at this format; the');
      L.push('template is fully determined.');
      L.push('');
    } else {
      for (const g of ['colour', 'textPlacement', 'image', 'graphics'] as Group[]) {
        const rows = f.candidates.filter(c => c.group === g);
        if (!rows.length) continue;
        L.push(`### ${GROUP_LABEL[g]} — ${rows.length} candidate${rows.length === 1 ? '' : 's'}`);
        L.push('');
        L.push('| Variable | ' + f.boards[0].campaign + ' | ' + f.boards[1].campaign + ' | Δ | Approve? |');
        L.push('|---|---|---|---|---|');
        for (const c of rows)
          L.push(`| ${c.label} | ${c.a} | ${c.b} | ${c.delta ?? '—'} | ☐ |`);
        L.push('');
      }
    }
    const fixedRows = Object.entries(f.fixed);
    if (fixedRows.length) {
      L.push('<details><summary>Fixed at this format — ' + fixedRows.length + ' variables the two boards agree on</summary>');
      L.push('');
      L.push('| Variable | Value |');
      L.push('|---|---|');
      for (const [k, v] of fixedRows) L.push(`| ${k} | ${v} |`);
      L.push('');
      L.push('</details>');
      L.push('');
    }
  }

  if (single.length) {
    L.push('## Carried by one board only');
    L.push('');
    L.push('One sample cannot say what may vary, so these propose no candidates. Their values are');
    L.push('taken as fixed.');
    L.push('');
    for (const f of single) L.push(`- **${f.label}** ${f.size[0]}×${f.size[1]} — ${f.note}`);
    L.push('');
  }
  if (absent.length) {
    L.push('## Carried by neither board');
    L.push('');
    for (const f of absent) L.push(`- **${f.label}** ${f.size[0]}×${f.size[1]}`);
    L.push('');
    L.push('These need a template from elsewhere — the whole corpus, a declared borrow from');
    L.push('another promotion type, or today\'s layout kept as-is and recorded as a gap.');
    L.push('');
  }
}

writeFileSync('docs/variation-study.md', L.join('\n'));

// --- console summary ---------------------------------------------------------
console.log('Two-board study\n');
for (const [type, body] of Object.entries(study.types)) {
  const d = body.formats.filter(f => f.status === 'diffable');
  const cands = d.flatMap(f => f.candidates);
  const byGroup = (g: string) => cands.filter(c => c.group === g).length;
  console.log(`${type.padEnd(12)} ${body.boards.join('  +  ')}`);
  console.log(`${''.padEnd(12)} ${d.length}/${FORMATS.length} formats diffable · ${cands.length} candidates`
    + ` (colour ${byGroup('colour')}, text ${byGroup('textPlacement')}, image ${byGroup('image')}, graphics ${byGroup('graphics')})`);
  for (const f of d) {
    const n = f.candidates.length;
    console.log(`${''.padEnd(14)}${f.label.padEnd(24)} ${n === 0 ? 'identical' : n + ' candidate' + (n === 1 ? '' : 's')}`);
  }
  console.log('');
}
console.log('Wrote docs/variation-study.md and src/design/study.json');
