/** Drives the plugin's brief path against a stub Figma, as far as a stub can go.
 *
 *  The build now runs through capture() and rebuildFrame() -- the same pair the
 *  Scan this page path uses -- and those touch far more of the Figma API than a
 *  stub should pretend to implement. Faking them well enough to pass would be
 *  testing the fake. So this covers what it can honestly reach: the bundle
 *  loads, the handler registers, a brief is read, a board of the RIGHT CAMPAIGN
 *  TYPE is chosen, and a library that has not been published fails with an
 *  instruction. Whether the artwork is right is settled by rendering it.
 */
/* Original header:
 *
 *  Everything else here checks a module. This runs the built bundle: it loads
 *  dist/code.js, captures the message handler the plugin registers, and sends
 *  it a brief, exactly as the panel would. It is the only check that would
 *  catch the plugin failing to run at all.
 *
 *  Both states are exercised, because the interesting one is the failure: with
 *  the library unpublished every import throws, and what matters is that the
 *  run says so in words someone can act on rather than quoting Figma. */
import { readFileSync } from 'node:fs';
let onmsg = null; const posted = [];
const node = (type, name, w = 100, h = 100) => {
  const n = { type, name, id: 'n' + Math.random().toString(36).slice(2, 7),
    width: w, height: h, x: 0, y: 0, children: [], fills: [],
    characters: type === 'TEXT' ? '70 % OFF' : undefined,
    getStyledTextSegments: function () { return type === 'TEXT'
      ? [{ characters: '70 % OFF', start: 0, end: 8, fontName: this._font }] : [] },
    setRangeFontName(a, b, f) { this._font = f },
    _font: { family: globalThis.__badFont ? 'PestoFresco' : 'Quiet Sans',
             style: globalThis.__badFont ? 'Regular' : 'Bold' },
    deleteCharacters(){}, insertCharacters(){},
    appendChild(c){ this.children.push(c) }, remove(){}, detachInstance(){ return this },
    setSharedPluginData(){}, createInstance(){ return this },
  };
  return n;
};
const board = () => {
  const root = node('FRAME', 'Hero', 1440, 920);
  root.fills = [{ type: 'IMAGE', imageHash: 'texture', visible: true }];
  const photo = node('RECTANGLE', 'photo', 700, 920);
  photo.fills = [{ type: 'IMAGE', imageHash: 'boardphoto', visible: true }];
  root.children = [photo, node('TEXT', 'offer')];
  return root;
};
globalThis.__html__ = '<html></html>';
globalThis.figma = {
  showUI(){}, mixed: Symbol('mixed'),
  ui: { set onmessage(f){ onmsg = f }, postMessage(m){ posted.push(m) } },
  clientStorage: { async getAsync(){ return null }, async setAsync(){}, async deleteAsync(){} },
  currentPage: { name: 'Page 1', children: [] },
  root: { children: [] },
  createPage(){ const p = { name: '', id: 'p1', children: [], appendChild(c){ this.children.push(c) } }; return p },
  async setCurrentPageAsync(){},
  async importComponentByKeyAsync(key){
    if (!globalThis.__published) { const e = new Error('Cannot find component with key ' + key.slice(0,8)); throw e }
    return board();
  },
  async loadFontAsync(f){ if (f.family === 'PestoFresco') throw new Error('Cannot load ' + f.family) },
  async listAvailableFontsAsync(){ return [
    { fontName: { family: 'Inter', style: 'Bold' } },
    { fontName: { family: 'Inter', style: 'Regular' } },
    { fontName: { family: 'Quiet Sans', style: 'Bold' } }] },
  getNodeByIdAsync: async () => null,
  notify(){},
};
(0, eval)(readFileSync('dist/code.js', 'utf8'));

const BRIEF = 'Spring Flash Sale. Up To 70% Off. 3 days only. Hero, square, 4:5 and story.';
const fail = [];

// Unpublished library: every import throws before anything is captured, so this
// path is fully reachable in a stub — and it is the one a user hits first.
globalThis.__published = false;
posted.length = 0;
await onmsg({ type: 'build', text: BRIEF, pursuit: 'hike' });
{
  const last = posted[posted.length - 1];
  if (!last || last.type !== 'error') fail.push(`unpublished: ended on ${last && last.type}, expected an error`);
  else if (!/publish the library/i.test(last.message))
    fail.push(`unpublished: the message does not say to publish — "${String(last.message).slice(0, 80)}"`);
}

// A spend-save brief must never be handed a bump board. This is checked on the
// pure modules, because it is decided before anything is drawn.
const { execFileSync } = await import('node:child_process');
const { rmSync } = await import('node:fs');
const mod = '/tmp/build-check-mods.mjs';
execFileSync('npx', ['esbuild', 'src/entry-check.ts', '--bundle', '--format=esm',
  '--outfile=' + mod, '--log-level=warning'], { stdio: 'inherit' });
const { readBrief: rb, matchBoard: mb } = await import(mod);
rmSync(mod, { force: true });
const LINKS = JSON.parse(await (await import('node:fs')).promises.readFile('src/links.json', 'utf8'));
const linkFor = (campaign, type, format) => {
  const own = LINKS.boards.find(b => b.campaign === campaign);
  const here = own && own.assets.find(a => a.format === format);
  if (here) return own;
  return LINKS.boards.find(b => b.type === type && b.assets.some(a => a.format === format)) || null;
};
for (const [text, wantType] of [
  ['Spend $300 and save $75 on full-price gear. Extra 65% off select items. Hero, square, story.', 'spend-save'],
  ['Spend And Save April. Spend $250 Save $50. Hero and socials.', 'spend-save'],
  ['Wk35-36 Bump. Extra 20% off with code CHILLY20. HP hero, square.', 'bump'],
  ['Spring Flash Sale. Up To 70% Off. 3 days only. Hero, square.', 'flash-sale'],
]) {
  const b = rb(text);
  if (b.type !== wantType) { fail.push(`"${text.slice(0, 30)}…" read as ${b.type}, expected ${wantType}`); continue; }
  const m = mb(b);
  if (m.board.type !== wantType) fail.push(`${wantType}: matched a ${m.board.type} board`);
  for (const f of b.formats) {
    const got = linkFor(m.board.campaign, b.type, f);
    if (got && got.type !== wantType)
      fail.push(`${wantType}/${f}: would link ${got.campaign}, a ${got.type} board`);
  }
}

if (fail.length) { for (const f of fail) console.error('build-check: ' + f); process.exit(1); }
console.log('build-check: the bundle loads and registers its handler; an unpublished library fails '
  + 'with an instruction; four briefs read to the right campaign type and link only boards of that '
  + 'type');
