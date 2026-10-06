/** Builds src/references.json from the dissected reference boards.
 *
 *  The 16 boards were measured once, by the previous plugin, into
 *  design-system/automation/plugin/src/campaign/dissections.json -- 2,932
 *  assets, 2MB. They are not re-measured here: re-reading sixteen Figma files
 *  would cost a fortune and reproduce what already exists, and the embedded
 *  copy is authoritative anyway.
 *
 *  What is dropped is the ~2,000 'measured-WxH' assets. Those are frames the
 *  dissection could not classify, named after their own pixel size, so they
 *  carry no role a brief could ask for. Keeping them would triple the bundle
 *  and make the embedded data impossible to read.
 *
 *  The per-board `direction` prose is dropped too -- 58KB explaining each
 *  board's design intent in sentences, which nothing reads. Re-add it from the
 *  source the moment something needs to show it.
 *
 *  Run: node scripts/embed-references.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = '../../design-system/automation/plugin/src/campaign/dissections.json';
const OUT = 'src/references.json';

/** The formats a brief can ask for. Everything else is a one-off. */
const FORMATS = new Set([
  'hero-desktop', 'hero-mobile', 'cplp-tile', 'compact-mobile',
  'paid-social-1x1', 'paid-social-4x5', 'paid-social-9x16',
  'text-banner', 'text-banner-mobile', 'gt', 'cb',
  'email-hero', 'email-body', 'logo-strip',
  'plp-badging-mock', 'pdp-badging-mock',
]);

const boards = JSON.parse(readFileSync(SRC, 'utf8'));
let kept = 0, dropped = 0;
const out = boards.map(b => ({
  campaign: b.campaign,
  fileKey: b.fileKey,
  type: b.type,
  measuredAt: b.interpretedAt,
  assets: b.assets.filter(a => {
    if (FORMATS.has(a.type)) { kept++; return true; }
    dropped++; return false;
  }).map(a => ({
    format: a.type,
    size: a.size,
    phases: a.phases,
    ground: a.ground,
    accent: a.accent,
    signature: a.signature,
    // The copy block is the thing a brief fills, so it is kept whole.
    copy: a.copy,
    // Where imagery sits, without the bitmaps: a rect and a corner radius.
    elements: (a.elements ?? []).map(e => ({ role: e.role, rect: e.rect, radius: e.radius })),
  })),
})).filter(b => b.assets.length);

writeFileSync(OUT, JSON.stringify({
  schemaVersion: 1,
  what: 'Reference boards the plugin grounds a brief in. Measured from the published '
      + 'SAC campaign files; see scripts/embed-references.mjs for what was dropped and why.',
  source: 'design-system/automation/plugin/src/campaign/dissections.json',
  boards: out,
}));

const byType = {};
for (const b of out) byType[b.type] = (byType[b.type] || 0) + 1;
const byFormat = {};
for (const b of out) for (const a of b.assets) byFormat[a.format] = (byFormat[a.format] || 0) + 1;
console.log(`embed-references: ${out.length} boards, ${kept} assets kept, ${dropped} one-offs dropped`);
console.log('  campaign types:', JSON.stringify(byType));
console.log('  formats:', Object.entries(byFormat).sort((a, b) => b[1] - a[1])
  .map(([k, v]) => `${k} ${v}`).join(', '));
