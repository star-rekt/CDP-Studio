/** Drives the plugin's brief-to-artwork path against a stub Figma.
 *
 *  Everything else here checks a module. This runs the built bundle: it loads
 *  dist/code.js, captures the message handler the plugin registers, and sends
 *  it a brief, exactly as the panel would. It is the only check that would
 *  catch the plugin failing to run at all.
 *
 *  Both states are exercised, because the interesting one is the failure: with
 *  the library unpublished every import throws, and what matters is that the
 *  run says so in words someone can act on rather than quoting Figma.
 */
import { readFileSync } from 'node:fs';
let onmsg = null; const posted = [];
const node = (type, name, w = 100, h = 100) => {
  const n = { type, name, id: 'n' + Math.random().toString(36).slice(2, 7),
    width: w, height: h, x: 0, y: 0, children: [], fills: [],
    characters: type === 'TEXT' ? '70 % OFF' : undefined,
    getStyledTextSegments: () => type === 'TEXT'
      ? [{ characters: '70 % OFF', start: 0, end: 8, fontName: { family: 'Quiet Sans', style: 'Bold' } }] : [],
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
  async loadFontAsync(){},
  async listAvailableFontsAsync(){ return [{ fontName: { family: 'Inter', style: 'Bold' } }] },
  getNodeByIdAsync: async () => null,
  notify(){},
};
(0, eval)(readFileSync('dist/code.js', 'utf8'));

const BRIEF = 'Spring Flash Sale. Up To 70% Off. 3 days only. Hero, square, 4:5 and story.';
const fail = [];
for (const published of [false, true]) {
  globalThis.__published = published;
  posted.length = 0;
  try {
    await onmsg({ type: 'build', text: BRIEF, pursuit: 'hike' });
  } catch (e) {
    fail.push(`published=${published}: the handler threw — ${e && e.message}`);
    continue;
  }
  const last = posted[posted.length - 1];
  if (!last) { fail.push(`published=${published}: the run posted nothing at all`); continue; }
  if (published) {
    if (last.type !== 'builtFromBrief') fail.push(`published: ended on ${last.type} — ${String(last.message).slice(0, 90)}`);
    else if (last.built.length < 4) fail.push(`published: built only ${last.built.length} frame(s)`);
    else if (!last.built.every(b => b.notes.some(n => /text run\(s\) rewritten/.test(n))))
      fail.push('published: a frame reported no text rewriting');
  } else {
    if (last.type !== 'error') fail.push(`unpublished: ended on ${last.type}, expected an error`);
    else if (!/publish the library/i.test(last.message))
      fail.push(`unpublished: the message does not say to publish — "${String(last.message).slice(0, 80)}"`);
  }
}

if (fail.length) { for (const f of fail) console.error('build-check: ' + f); process.exit(1); }
console.log('build-check: a brief built 4 frames through the bundle, and an unpublished library '
  + 'failed with an instruction rather than a Figma error');
