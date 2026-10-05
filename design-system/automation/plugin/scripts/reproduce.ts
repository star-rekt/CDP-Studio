/** Can the plugin reproduce a reference board from that board's own brief?
 *
 *  Before asking what may vary, ask whether the thing varies from the right
 *  starting point. This takes a brief we hold AND the board that brief produced,
 *  grounds the plugin on that board, and compares what the renderer would draw
 *  against what the board actually is.
 *
 *  It runs headless. Every input to the layout decision is a pure function --
 *  the renderers only draw what these return -- so the chain can be replayed
 *  exactly without Figma, including WHICH source in the chain won. That last
 *  part is the point: the copy box has eight possible sources, and a build can
 *  be perfectly grounded and still take its copy box from somewhere else.
 */
import { readFileSync } from 'node:fs';
import { readDraft, planCampaign, type Asset } from '../src/campaign/planner';
import { campaignSupport } from '../src/campaign/support';
import { setGrounding, elementsFromAsset } from '../src/campaign/grounding';
import { regionsFromReference, groundedRegions, layoutFromVariables } from '../src/campaign/exploration';
import { selectedRegions } from '../src/campaign/finished-layout';
import { findAsset } from '../src/campaign/dissection';
import dissections from '../src/campaign/dissections.json';

const BRIEF = 'docs/fixtures/campfire20-brief.md';
const FILE_KEY = 'KTT9L7vtH7mLULJN8ZMNPW';   // SC26_0038 Wk20 Bump CAMPFIRE20

type Box = { x: number; y: number; width: number; height: number };
type Rect = [number, number, number, number];
const corpus = dissections as unknown as {
  fileKey: string; campaign: string;
  assets: { type: string; size: [number, number]; copy?: { rect: Rect; capHeight?: number } | null }[];
}[];
const board = corpus.find(c => c.fileKey === FILE_KEY)!;

const brief = readFileSync(BRIEF, 'utf8');
const draft = readDraft(brief);
const plan = planCampaign(draft);
const support = campaignSupport(brief);

// Ground exactly as main.ts does for a supplied reference. The group carries no
// live boards, which is the normal case: no Figma token, answer from the corpus.
const g = setGrounding(support.campaignType ?? 'bump',
  [{ fileKey: FILE_KEY, name: board.campaign, boards: [] }] as never,
  support.leadsWith ?? 'offer');

/** Replays the copy-box precedence chain of whichever renderer draws variant v,
 *  and reports which source won. finished-render.ts:86-92 then :123-131 for
 *  variant 0; exploration-render.ts:45-46 then :95-103 for variants 1 and 2. */
function copyBoxFor(a: Asset, v: number): { box: Box | null; source: string } {
  const w = a.width, h = a.height || Math.round(a.width * 0.64);
  const bundle = g.grounded ? g.bundles(3, [w, h])[v] : undefined;
  if (!bundle) return { box: null, source: 'ungrounded — seeded recipe' };

  // The region chain. layoutFromVariables is in the finished chain only.
  const built = v === 0 && bundle.vars && (bundle.vars.typeBlock || bundle.vars.photos.length)
    ? { r: layoutFromVariables(bundle.vars, bundle.refAspect, w, h), src: 'layoutFromVariables (live board)' }
    : bundle.rv
      ? { r: regionsFromReference(bundle.rv, w, h), src: 'regionsFromReference (dissection)' }
      : null;
  const boxes = built ?? (v === 0
    ? { r: selectedRegions(bundle.archetype ? 0 : 0, w, h, plan.styleSeed), src: 'selectedRegions (seeded table)' }
    : { r: groundedRegions(bundle.archetype, bundle.copySide, w, h), src: 'groundedRegions (archetype table)' });

  // ...and then the override chain, which can discard everything above.
  const ma = bundle.match && bundle.match.asset.copy;
  if (ma) {
    const r = ma.rect as Rect;
    return { box: { x: r[0] * w, y: r[1] * h, width: r[2] * w, height: r[3] * h },
      source: `match.asset.copy — OVERRIDES ${boxes.src}` };
  }
  const els = bundle.match ? elementsFromAsset(bundle.match, w, h) : [];
  const frameArea = w * h;
  const host = els.filter(e => e.holdsText && !e.coversFrame
    && e.box.width * e.box.height > frameArea * 0.10 && e.box.width > w * 0.25)
    .sort((x, y) => y.box.width * y.box.height - x.box.width * x.box.height)[0];
  if (host) {
    const inset = Math.max(8, host.box.width * 0.055);
    return { box: { x: host.box.x + inset, y: host.box.y + inset,
      width: host.box.width - inset * 2, height: host.box.height - inset * 2 },
      source: `replayed copyHost — OVERRIDES ${boxes.src}` };
  }
  return { box: boxes.r.copy, source: boxes.src };
}

/** What the board itself does at this format, if it carries one. */
function reference(w: number, h: number) {
  const m = findAsset(FILE_KEY, w, h);
  if (!m || m.matchedBy !== 'type' || !m.asset.copy) return null;
  const r = m.asset.copy.rect as Rect;
  return { type: m.asset.type, size: m.asset.size,
    box: { x: r[0] * w, y: r[1] * h, width: r[2] * w, height: r[3] * h },
    frac: r, capHeight: m.asset.copy.capHeight ?? 0 };
}

// --- report ------------------------------------------------------------------
console.log(`Reproduction test\n`);
console.log(`Brief     ${BRIEF}`);
console.log(`Board     ${board.campaign} (${board.assets.length} assets)`);
console.log(`Classified as ${support.kind}; grounded: ${g.grounded}; mode ${g.groundMode}\n`);

const exports_ = plan.assets.filter(a => !a.preview);
console.log(`The brief asks for ${exports_.length} exports at ${new Set(exports_.map(a => a.width + 'x' + (a.height || 0))).size} distinct sizes.\n`);

const pct = (n: number) => (n * 100).toFixed(1) + '%';
let matched = 0, overridden = 0, noRef = 0;
const rows: string[] = [];
const seen = new Set<string>();
for (const a of exports_) {
  const w = a.width, h = a.height || Math.round(a.width * 0.64);
  const key = `${w}x${h}`;
  if (seen.has(key)) continue;
  seen.add(key);
  const ref = reference(w, h);
  const got = copyBoxFor(a, 0);
  if (!ref) {
    noRef++;
    rows.push(`  ${key.padEnd(10)} ${(a.placement + ' ' + (a.viewport ?? '')).padEnd(26)} `
      + `REFERENCE HAS NO ASSET OF THIS FORMAT — plugin draws from ${got.source}`);
    continue;
  }
  if (!got.box) { rows.push(`  ${key.padEnd(10)} ungrounded`); continue; }
  const dx = Math.abs(got.box.x - ref.box.x) / w, dy = Math.abs(got.box.y - ref.box.y) / h;
  const dw = Math.abs(got.box.width - ref.box.width) / w, dh = Math.abs(got.box.height - ref.box.height) / h;
  const worst = Math.max(dx, dy, dw, dh);
  const ok = worst <= 0.01;
  if (ok) matched++;
  if (/OVERRIDES/.test(got.source)) overridden++;
  rows.push(`  ${key.padEnd(10)} ${(a.placement + ' ' + (a.viewport ?? '')).padEnd(26)} `
    + `${ok ? 'MATCH  ' : 'DIFFERS'} worst ${pct(worst).padStart(7)}  ref=${ref.type}  via ${got.source}`);
}
console.log('Variant 1 (the one that is supposed to BE the reference):\n');
console.log(rows.join('\n'));
console.log(`\n  ${matched} match, ${rows.length - matched - noRef} differ, ${noRef} have no reference asset.`);
console.log(`  ${overridden} took their copy box from an override rather than the grounded regions.\n`);

// --- do the three variants differ at all? ------------------------------------
console.log('Do the three variants differ? (paid social 1080x1350)\n');
for (let v = 0; v < 3; v++) {
  const r = copyBoxFor({ width: 1080, height: 1350 } as Asset, v);
  const b = g.bundles(3, [1080, 1350])[v];
  console.log(`  variant ${v + 1}: box=${r.box ? `${Math.round(r.box.x)},${Math.round(r.box.y)} ${Math.round(r.box.width)}x${Math.round(r.box.height)}` : 'none'}`
    + `  archetype=${b?.archetype}  cap=${b?.rv?.capHeight}  moved=[${b?.rvMoved.join(',') || '-'}]`);
  console.log(`             via ${r.source}`);
}

// --- counterfactual ----------------------------------------------------------
// The same three variants with the match.asset.copy override removed, so the
// grounded regions stand. If the variants differ here and not above, the
// override is what is flattening them.
console.log('\nSame three, with the match.asset.copy override removed:\n');
for (let v = 0; v < 3; v++) {
  const b = g.bundles(3, [1080, 1350])[v];
  const r = b && b.rv ? regionsFromReference(b.rv, 1080, 1350) : null;
  console.log(`  variant ${v + 1}: box=${r ? `${Math.round(r.copy.x)},${Math.round(r.copy.y)} ${Math.round(r.copy.width)}x${Math.round(r.copy.height)}` : 'none'}`
    + `  photos=${r ? r.photos.length : '-'}  align=${b?.rv?.align}  tone=${b?.rv?.tone}  cap=${b?.rv?.capHeight}`);
}

// --- with the three-tier resolver --------------------------------------------
import { resolveFormat } from '../src/design/resolve';
import { assetTypeForSize } from '../src/campaign/dissection';
console.log('\n\nSame thirteen formats, through the three-tier resolver:\n');
const tally: Record<string, number> = {};
const seen2 = new Set<string>();
for (const a of exports_) {
  const w = a.width, h = a.height || Math.round(a.width * 0.64);
  const key = `${w}x${h}`;
  if (seen2.has(key)) continue;
  seen2.add(key);
  const fmt = assetTypeForSize(w, h);
  if (!fmt) { tally['no asset type'] = (tally['no asset type'] ?? 0) + 1;
    console.log(`  ${key.padEnd(10)} ${(a.placement + ' ' + (a.viewport ?? '')).padEnd(26)} assetTypeForSize returns null`);
    continue; }
  const r = resolveFormat(FILE_KEY, support.campaignType ?? 'bump', fmt, w, h);
  tally[r.tier] = (tally[r.tier] ?? 0) + 1;
  console.log(`  ${key.padEnd(10)} ${(a.placement + ' ' + (a.viewport ?? '')).padEnd(26)} ${r.tier.padEnd(17)} ${r.explains}`);
  if (r.layout) console.log(`${''.padEnd(39)}cap=${r.layout.capHeight} align=${r.layout.align} photos=${r.layout.photos.length} ground=${r.layout.groundRole}`);
  console.log(`${''.padEnd(39)}look: type=${r.look.typeColour} accent=${r.look.accentHue} budget=${r.look.accentBudget}`);
}
console.log('\n  ' + Object.entries(tally).map(([k, n]) => `${k}: ${n}`).join(' · '));
