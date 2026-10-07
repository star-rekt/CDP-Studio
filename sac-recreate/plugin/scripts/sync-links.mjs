/** Rebuilds src/links.json from the library inventory.
 *
 *  The table used to be kept by hand, and that is how 204 deliverable frames
 *  sat uncomponentised on the pasted boards while briefs were told their assets
 *  did not exist. It is now derived: data/library-components.txt is a dump of
 *  every SC/v1/Board component in the design-system file, and this turns it
 *  into the table the plugin reads.
 *
 *  To refresh the dump, run this in the library with use_figma and paste the
 *  result into data/library-components.txt:
 *
 *    for each board page: page.findAllWithCriteria({types:['COMPONENT']})
 *      .filter(c => c.name.startsWith('SC/v1/Board/'))
 *      -> `${code} ${format} ${phase === 'ends' ? 'E' : 'L'} ${c.key}`
 */
import { readFileSync, writeFileSync } from 'node:fs';

const TYPE = {
  SC26_0060: 'bump', SC26_0058: 'bump', SC25_0042: 'bump',
  SC26_0055: 'flash-sale', SC26_0047: 'flash-sale', SC26_0021: 'flash-sale',
  SC26_0027: 'named-sale', SC26_0054: 'named-sale',
  SC26_0015: 'spend-save', SC26_0025: 'spend-save',
};
const NAME = {
  SC26_0060: 'SC26_0060 Wk35-36 Bump', SC26_0058: 'SC26_0058 Wk33 Bump',
  SC25_0042: 'SC25_0042 Week 31', SC26_0055: 'SC26_0055 Labor Day Weekend Flash Sale',
  SC26_0047: 'SC26_0047 Winter in July Flash Sale', SC26_0021: 'SC26_0021 Flash Sale Apr 4',
  SC26_0027: 'SC26_0027 Memorial Day Sale', SC26_0054: 'SC26_0054 LDS Campaign',
  SC26_0015: 'SC26_0015 Spend And Save March', SC26_0025: 'SC26_0025 Spend and Save April',
};
const FILE = 'ioB3sP8LwBiTUPQN7jlF81';

const seen = new Set();
const boards = new Map();
for (const line of readFileSync('data/library-components.txt', 'utf8').split('\n')) {
  const m = line.trim().match(/^(\S+)\s+(\S+)\s+([LE])\s+([0-9a-f]{40})$/);
  if (!m) continue;
  const [, code, format, ph, key] = m;
  if (seen.has(key)) continue;
  seen.add(key);
  if (!boards.has(code)) boards.set(code, []);
  boards.get(code).push({ format, key, phase: ph === 'E' ? 'Ends Today' : 'Launch' });
}

const out = [...boards.entries()]
  .sort(([a], [b]) => (TYPE[a] ?? 'zz').localeCompare(TYPE[b] ?? 'zz') || a.localeCompare(b))
  .map(([code, assets]) => ({
    campaign: NAME[code] ?? code, type: TYPE[code] ?? 'bump', fileKey: FILE,
    assets: assets.sort((x, y) => x.format.localeCompare(y.format) || x.phase.localeCompare(y.phase)),
  }));

writeFileSync('src/links.json', JSON.stringify({
  schemaVersion: 1,
  what: 'Reference boards the plugin links to. Every deliverable frame on every pasted board is a '
      + 'published component and every one is listed here. Derived from data/library-components.txt '
      + 'by scripts/sync-links.mjs — not kept by hand, because keeping it by hand is how 204 frames '
      + 'sat uncomponentised while briefs were told their assets did not exist.',
  boards: out,
}, null, 1));

const byFormat = {};
for (const b of out) for (const a of b.assets) byFormat[a.format] = (byFormat[a.format] || 0) + 1;
console.log(`sync-links: ${seen.size} components across ${out.length} boards, `
  + `${Object.keys(byFormat).length} formats`);
console.log('  ' + Object.entries(byFormat).sort((a, b) => b[1] - a[1])
  .map(([k, v]) => `${k} ${v}`).join(' · '));
