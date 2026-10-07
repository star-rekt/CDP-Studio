/** Checks what propose() actually offers, and what it refuses.
 *
 *  Three things shipped broken and none of them were visible from the code:
 *  the list was capped at two so the placement variation was computed and then
 *  dropped on every frame; the accent was the single highest-contrast colour on
 *  the board, so a red primary came back purple on every frame forever; and the
 *  contrast check that was supposed to prevent an unreadable swap never fired,
 *  because it only looked for type nested INSIDE the painted node and a lockup
 *  puts the headline beside the panel, not in it.
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const out = '/tmp/variations-check.mjs';
execFileSync('npx', ['esbuild', 'src/variations.ts', '--bundle', '--format=esm',
  '--outfile=' + out, '--log-level=warning'], { stdio: 'inherit' });
const { propose } = await import(out);
rmSync(out, { force: true });

const size = () => ({ width: 2400, height: 1600 });
// A lockup as the boards actually build one: a red panel with the headline
// OVER it as a sibling, a rounded corner, and a photograph behind the lot.
const frame = (name) => ({
  name, type: 'FRAME', w: 1080, h: 1080, x: 0, y: 0,
  fills: [{ type: 'IMAGE', visible: true, imageHash: 'abc', scaleMode: 'FILL',
            imageTransform: [[1, 0, 0], [0, 1, 0]] }],
  children: [
    { name: 'panel', type: 'RECTANGLE', x: 40, y: 600, w: 520, h: 300, cornerRadius: 12,
      fills: [{ type: 'SOLID', visible: true, color: '#E01B2E' }] },
    { name: 'offer', type: 'TEXT', x: 60, y: 640, w: 460, h: 120, characters: '70% OFF',
      segments: [{ fills: [{ type: 'SOLID', visible: true, color: '#FFFFFF' }] }] },
  ],
});
const PALE = ['#FFE66D', '#EADBC8'];          // unreadable under white type
const board = [
  { hex: '#E01B2E', paints: 9, area: 5.0e6, onText: 0 },
  { hex: '#4B2E83', paints: 4, area: 2.0e6, onText: 0 },
  { hex: '#F26A21', paints: 6, area: 3.0e6, onText: 0 },
  { hex: '#FFE66D', paints: 8, area: 4.0e6, onText: 0 },   // big area: wins on area alone
  { hex: '#EADBC8', paints: 7, area: 3.5e6, onText: 0 },
];

const fail = [];
const names = Array.from({ length: 60 }, (_, i) => 'frame_' + i);
const runs = names.map(n => propose(frame(n), board, size));

// 1. All three knobs reach the canvas.
const kinds = new Set(runs.flat().map(v => v.id));
for (const id of ['colour', 'corners', 'relocate'])
  if (!kinds.has(id)) fail.push(`no frame was offered the '${id}' variation`);
if (runs.some(r => r.length < 3)) fail.push('a frame got fewer than 3 variations with all three available');

// 2. The accent is not the same colour every time.
const picked = {};
for (const r of runs) {
  const c = r.find(v => v.recolour);
  if (!c) { fail.push('a frame got no colour variation'); continue; }
  const to = Object.values(c.recolour)[0];
  picked[to] = (picked[to] || 0) + 1;
}
if (Object.keys(picked).length < 2)
  fail.push(`every frame recoloured to the same hex: ${JSON.stringify(picked)}`);

// 3. Never to one that makes the type unreadable. This is the check that was
//    silently passing on an empty set before.
for (const p of PALE)
  if (picked[p]) fail.push(`${p} chosen ${picked[p]}x — white type on it is under 3:1`);

// 4. The graphic knob offers both directions.
const corner = new Set(runs.flat().filter(v => v.corners).map(v => v.corners));
if (corner.size < 2) fail.push(`corners only ever went one way: ${[...corner]}`);

// 5. A chosen pursuit is honoured. Left on 'any', the pool includes the sea,
//    which is how a sale with nothing to do with water was handed a beach.
for (const pursuit of ['hike', 'camp', 'water-swim', 'landscape']) {
  const zones = names.slice(0, 24)
    .map(n => propose(frame(n), board, size, pursuit).find(v => v.relocate))
    .filter(Boolean).map(v => v.relocate.zone.id);
  if (!zones.length) { fail.push(`pursuit '${pursuit}' offered no photograph at all`); continue; }
  const stray = [...new Set(zones)].filter(z => !z.startsWith(pursuit + '-'));
  if (stray.length) fail.push(`pursuit '${pursuit}' returned ${stray.join(', ')}`);
}

// 6. The copy that moves is the lockup, not every scrap of type. Measured off
//    SC26_0021's own 1x1: three copy pieces stacked at y 0.38-0.70 and the
//    '& MORE' brand bar pinned across the bottom at y 0.91. Counting the bar
//    makes the block 0.96 x 0.61, which is refused as too large to be a lockup,
//    and the frame silently loses the variation. On the 9x16 the same bar sits
//    0.03 away and must be KEPT -- there it is part of the block.
const piece = (n, x, y, w, h, fw, fh) => ({
  name: n, type: 'GROUP', x: x * fw, y: y * fh, w: w * fw, h: h * fh,
  children: [{ name: n + ' t', type: 'TEXT', x: 0, y: 0, w: 1, h: 1,
               characters: n, segments: [{ fills: [] }] }],
});
const photo = { type: 'IMAGE', visible: true, imageHash: 'a', scaleMode: 'CROP',
                imageTransform: [[1, 0, 0], [0, 1, 0]] };
const withBar = (name, fw, fh, rows) => ({
  name, type: 'FRAME', w: fw, h: fh, x: 0, y: 0, fills: [photo],
  children: rows.map(r => piece(r[0], r[1], r[2], r[3], r[4], fw, fh)),
});
const oneByOne = withBar('sq', 1080, 1080, [
  ['offer', 0.204, 0.587, 0.769, 0.114], ['flash', 0.366, 0.488, 0.607, 0.064],
  ['days', 0.568, 0.380, 0.405, 0.073], ['& MORE bar', 0.021, 0.909, 0.957, 0.079]]);
if (!propose(oneByOne, board, size).some(v => v.relocate))
  fail.push('the 1x1 with a brand bar pinned to its bottom edge got no placement variation — '
    + 'the bar is being counted as part of the lockup');

const story = withBar('story', 1080, 1920, [
  ['offer', 0.098, 0.302, 0.805, 0.067], ['flash', 0.183, 0.244, 0.635, 0.038],
  ['days', 0.289, 0.180, 0.423, 0.043], ['& MORE bar', 0.050, 0.396, 0.900, 0.042]]);
const storyNotes = [];
const storyMove = propose(story, board, size, '', storyNotes).find(v => v.relocate);
if (!storyMove) fail.push('the 9x16 got no placement variation: ' + (storyNotes[0] || 'no reason given'));

// 7. A frame that cannot take the variation says why, rather than going quiet.
const tall = withBar('hero', 1418, 906, [
  ['offer', 0.364, 0.457, 0.585, 0.136], ['sub', 0.524, 0.635, 0.425, 0.042],
  ['cta', 0.655, 0.786, 0.294, 0.115], ['flash', 0.487, 0.339, 0.462, 0.076],
  ['days', 0.641, 0.210, 0.308, 0.087]]);
const tallNotes = [];
propose(tall, board, size, '', tallNotes);
if (!tallNotes.some(n => n.startsWith('copy not moved:')))
  fail.push('a frame that got no placement variation gave no reason for it');

// What the photography iteration may replace. Every case here is a node seen
// on a real board, and every SKIP is something that took a hiking photograph
// at some point in this build's history.
{
  const mod = '/tmp/variations-photo.mjs';
  const { execFileSync } = await import('node:child_process');
  const { rmSync } = await import('node:fs');
  execFileSync('npx', ['esbuild', 'src/entry-check.ts', '--bundle', '--format=esm',
    '--outfile=' + mod, '--log-level=warning'], { stdio: 'inherit' });
  const { isPhotography, ZONE_LIST, choose, pursuitOf } = await import(mod);
  rmSync(mod, { force: true });

  // Seven emails off one component must not be seven copies of one
  // photograph. The pool is rotated by the copy's index and the seed is held
  // still, so copy i takes element i of the cluster; varying both re-randomised
  // the choice and gave three distinct pictures out of seven on hike and one
  // out of seven on camp. A cluster cannot yield more pictures than it holds,
  // so the bar is that ceiling, not a fixed number.
  for (const [pursuit, runs] of [['hike', 7], ['camp', 7], ['climb', 7], ['', 9]]) {
    const pool = ZONE_LIST.filter(z => !pursuit || pursuitOf(z.id) === pursuit);
    const seen = [];
    for (let i = 0; i < runs; i++) {
      const turn = ((i % pool.length) + pool.length) % pool.length;
      const use = turn ? [...pool.slice(turn), ...pool.slice(0, turn)] : pool;
      seen.push(choose('CAMPAIGN/email-hero' + 'node', use).id);
    }
    const want = Math.min(pool.length, runs);
    if (new Set(seen).size !== want)
      fail.push(`${pursuit || 'any'}: ${runs} copies over ${pool.length} photograph(s) gave `
        + `${new Set(seen).size} distinct, and the cluster allows ${want}`);
    // And consecutive copies must never land on the same picture.
    for (let i = 1; i < seen.length; i++)
      if (pool.length > 1 && seen[i] === seen[i - 1])
        fail.push(`${pursuit || 'any'}: copies ${i} and ${i + 1} drew the same photograph`);
  }

  // 'Photography changed' is one of the three design iterations, and on a
  // brief naming two social concepts it has to be a different photograph from
  // the one its own concept is already carrying -- otherwise the iteration
  // that exists to change the picture changes nothing. Base i takes element i,
  // its variant takes element i + copies.
  for (const pursuit of ['hike', 'camp', '']) {
    const pool = ZONE_LIST.filter(z => !pursuit || pursuitOf(z.id) === pursuit);
    const pick = (off) => {
      const t = ((off % pool.length) + pool.length) % pool.length;
      const use = t ? [...pool.slice(t), ...pool.slice(0, t)] : pool;
      return choose('SALE/paid-social-1x1' + 'node', use).id;
    };
    const copies = 2;
    for (let i = 0; i < copies; i++) {
      if (pool.length <= copies) continue;   // too small to promise anything
      if (pick(i) === pick(i + copies))
        fail.push(`${pursuit || 'any'}: concept ${i + 1}'s photography iteration drew the same `
          + 'picture its base is already carrying');
    }
  }
  const PHONE = 694 * 1420, HERO = 1418 * 906;

  // The real case that drove the structural rule, measured off SC26_0058's
  // email hero: the ticket behind 'EXTRA 20% OFF' is a boolean operation
  // called 'Subtract', 774x372 in a 1200x826 frame. Every size rule passes it
  // and its name says nothing, so only its grouping tells you what it is.
  {
    const EMAIL = 1200 * 826;
    if (isPhotography('Subtract / Group 2920', 774, 372, EMAIL, false, true))
      fail.push('the ticket behind the email headline was taken for a photograph');
    // ...and the same shape with no type grouped alongside it still is one.
    if (!isPhotography('Subtract / Group 2920', 774, 372, EMAIL, false, false))
      fail.push('a large shape with no type beside it should still be a photograph');
    // A photo tile sitting straight on the root is a picture, and the root
    // holds type somewhere on every board -- so the rule must look at the
    // node's own group, not the frame.
    if (!isPhotography('photo-tile / hero', 431, 446, HERO, false, false))
      fail.push('a photo tile on the root was taken for a copy plate');
  }

  const cases = [
    // [path, w, h, frameArea, isRoot, shouldSwap, why]
    ['hero / (root)', 1418, 906, HERO, true, true, 'the bleed photograph'],
    ['Image 1 (hero) / Group 3498', 431, 446, HERO, false, true, 'a hero photo tile'],
    ['iPhone 12 Pro / Device Frame', 694, 1420, PHONE, false, false, 'device chrome'],
    ['Browser / (root)', 634, 89, PHONE, false, false, 'browser chrome'],
    ['1:1 / PLI Container', 282, 282, PHONE, false, false, 'a product tile'],
    ['23D8BDEF-41C9-41 / Header', 634, 85, PHONE, false, false, 'a header asset, named nothing'],
    ['Rectangle 3540 / Frame', 634, 85, PHONE, false, false, 'a bar by shape, unnamed'],
    ['SAC_Powered By_Logo_Dark / Group', 188, 86, HERO, false, false, 'a brand mark'],
  ];
  for (const [path, w, h, area, isRoot, want, why] of cases) {
    const got = isPhotography(path, w, h, area, isRoot);
    if (got !== want)
      fail.push(`photography: ${JSON.stringify(path)} ${w}x${h} came back ${got ? 'swappable' : 'skipped'} — it is ${why}`);
  }
}

if (fail.length) { for (const f of fail) console.error('variations-check: ' + f); process.exit(1); }
console.log(`variations-check: 3 variations each, accent spread over ${Object.keys(picked).length} `
  + `colours (${Object.entries(picked).map(([k, v]) => k + '×' + v).join(' ')}), `
  + `${PALE.length} unreadable refused, corners both ways, 4 pursuits stayed in cluster, `
  + `brand bar excluded from the lockup, skips explained, `
  + `photography told from chrome by name and by shape`);
