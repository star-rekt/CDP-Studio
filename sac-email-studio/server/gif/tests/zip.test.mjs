// The PNG zip carries a .gif for each photo slot the designer made a GIF. Chrome is replaced (a fake
// `shoot` that says where each slot is, a fake render page), so this needs ffmpeg but no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const data = mkdtempSync(join(tmpdir(), 'gif-zip-'));
process.env.SAC_STUDIO_DATA_DIR = data;
const { pngZip } = await import('../../export.ts');
const { gifOfRecipe } = await import('../route.ts');
const { put } = await import('../../sessions.ts');
const { png, delays, skipFfmpeg } = await import('./support.mjs');
const { inspectGif } = await import('../encode.mjs');
test.after(() => rmSync(data, { recursive: true, force: true }));

const ASSETS = [
  { id: 'email-body/e1/base', format: 'email-body', label: 'Design 1', size: [1200, 900] },
  { id: 'email-body/e2/base', format: 'email-body', label: 'Design 2', size: [1200, 700] },
];
const SLOT = 'email-body/e1/base/hero/photo';
const gif = (hold = 1.2) => ({ images: ['/photos/brand-04.jpg', '/photos/camp-01.jpg', '/photos/brand-05.jpg'].map(src => ({ src })), motion: { transition: 'cut', hold } });

/** Fake Chrome: every shot is a solid PNG, and the page says where the slot sits. */
const deps = (parts = { 'email-body/e1/base': [{ id: SLOT, kind: 'picture', box: [40, 120, 300, 200] }] }) => {
  const shots = [];
  return {
    shots,
    deps: {
      async shoot(url, w, h, file) {
        shots.push(url);
        writeFileSync(file, png(8, 8, () => [9, 9, 9, 255]));
        const asset = decodeURIComponent(new URL(url).searchParams.get('shot'));
        return { ok: true, file, small: file, w, h, parts: parts[asset] ?? [], ms: 0 };
      },
      gif: recipe => gifOfRecipe(recipe, async (_url, w, h) => {
        let k = 0;
        return { eval: async () => true, screenshot: async () => png(w, h, () => [(k++ === 0 ? 200 : 40), 90, 90, 255]), stderr: () => '', close: async () => {} };
      }),
    },
  };
};

const entries = zip => spawnSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).stdout.trim().split('\n').sort();
const inside = (zip, name) => spawnSync('unzip', ['-p', zip, name], { maxBuffer: 1 << 26 }).stdout;
async function zipOf(session, d) {
  const out = join(data, `${session}.zip`);
  writeFileSync(out, await pngZip(session, 'Zip test', ASSETS, 'http://localhost:1', d.deps));
  return out;
}

test('a slot with a recipe gets its .gif beside the asset PNG, at the slot\'s box, one frame per image, the hold as delay', { skip: skipFfmpeg, timeout: 60000 }, async () => {
  await put('zip1', { edits: { gif: { [SLOT]: gif() } } });
  const d = deps();
  const zip = await zipOf('zip1', d);
  assert.deepEqual(entries(zip).map(n => n.split('/').pop()).filter(Boolean),
    ['01-email-body-design-1-hero-photo.gif', '01-email-body-design-1.png', '02-email-body-design-2.png']);
  const name = entries(zip).find(n => n.endsWith('.gif'));
  const bytes = inside(zip, name);
  const info = inspectGif(bytes);
  assert.deepEqual([info.width, info.height, info.frames, info.loops], [300, 200, 3, true]);
  assert.deepEqual(delays(bytes).map(x => Math.round(x * 10) / 10), [1.2, 1.2, 1.2]);
});

test('no recipe, no .gif: the zip is the PNGs only', async () => {
  await put('zip2', { edits: { pic: {} } });
  const zip = await zipOf('zip2', deps());
  assert.deepEqual(entries(zip).map(n => n.split('/').pop()).filter(Boolean), ['01-email-body-design-1.png', '02-email-body-design-2.png']);
});

test('a recipe on a slot the page does not draw fails the export and says which slot', async () => {
  await put('zip3', { edits: { gif: { [SLOT]: gif() } } });
  await assert.rejects(zipOf('zip3', deps({})), /the GIF on email-body\/e1\/base\/hero\/photo has no slot on the page/);
});

test('a recipe belongs to the asset whose id starts its slot id, and to no other', { skip: skipFfmpeg, timeout: 60000 }, async () => {
  await put('zip4', { edits: { gif: { 'email-body/e2/base/hero/photo': gif(1) } } });
  const d = deps({ 'email-body/e2/base': [{ id: 'email-body/e2/base/hero/photo', kind: 'picture', box: [0, 0, 120, 90] }] });
  const zip = await zipOf('zip4', d);
  assert.deepEqual(entries(zip).map(n => n.split('/').pop()).filter(Boolean),
    ['01-email-body-design-1.png', '02-email-body-design-2-hero-photo.gif', '02-email-body-design-2.png']);
  const info = inspectGif(inside(zip, entries(zip).find(n => n.endsWith('.gif'))));
  assert.deepEqual([info.width, info.height], [120, 90]);
});
