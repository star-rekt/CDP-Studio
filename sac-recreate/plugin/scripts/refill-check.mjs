/** Checks that a captured board, refilled for a brief, says the right words.
 *
 *  A brief does not draw a layout here -- it reproduces a capture of a board
 *  that shipped and changes the text the brief determines. So what matters is
 *  that the right runs change, the wrong ones do not, and the styled segments
 *  still line up with the characters afterwards.
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const out = '/tmp/refill-check.mjs';
execFileSync('npx', ['esbuild', 'src/entry-check.ts', '--bundle', '--format=esm',
  '--outfile=' + out, '--log-level=warning'], { stdio: 'inherit' });
const { readBrief, refill, rewrite, formatOf } = await import(out);
rmSync(out, { force: true });

const fail = [];
const text = (id, runs) => ({
  id, name: 't' + id, type: 'TEXT', x: 0, y: 0, w: 10, h: 10, iw: 10, ih: 10,
  characters: runs.join(''),
  segments: runs.map((c, i) => ({
    start: runs.slice(0, i).join('').length, end: runs.slice(0, i + 1).join('').length,
    characters: c, fontName: { family: 'Q', style: 'B' }, fontSize: 40 - i,
    textCase: 'ORIGINAL', textDecoration: 'NONE',
    lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 }, fills: [],
  })),
});
const img = (hash) => ({ type: 'IMAGE', visible: true, imageHash: hash, scaleMode: 'FILL' });

// A board as captured: a photo behind, a paper texture on the frame itself,
// and the lockup split across styled runs the way these boards really are.
const board = () => ({
  id: 'root', name: 'SC26 Hero', type: 'FRAME', x: 0, y: 0, w: 1440, h: 920, iw: 1440, ih: 920,
  fills: [img('texture-hash')],
  children: [
    { id: 'p1', name: 'photo', type: 'RECTANGLE', x: 0, y: 0, w: 700, h: 920, iw: 700, ih: 920,
      fills: [img('board-photo-hash')] },
    text('a', ['UP', ' TO ', '70 % OFF']),
    text('b', ['FLASH SALE']),
    text('c', ['3 DAYS ONLY']),
    text('d', ['CODE CHILLY20']),
    text('e', ['Shop Now']),
    text('f', ['Shop The Sale']),
    text('g', ['EXTRA ', '$75 OFF']),
    text('h', ['Sitewide, valid on orders of $300+']),
    text('i', ['CHILLY20']),
  ],
});

const brief = readBrief('Summer Flash Sale. Up to 50% off. 4 days only. Code SUNNY30. Hero.');
const spec = board();
// Styled runs per node BEFORE the rewrite. A node reading 'UP TO 70 % OFF'
// carries three sizes across it; collapsing them to one flattens the lockup,
// and counting after the fact cannot see that it happened.
const segsBefore = Object.fromEntries(spec.children.filter(c => c.type === 'TEXT')
  .map(c => [c.id, c.segments.map(s => s.fontSize)]));
const r = refill(spec, brief, 'hike', 'seed');
const got = Object.fromEntries(spec.children.filter(c => c.type === 'TEXT').map(c => [c.id, c.characters]));

const want = {
  a: 'UP TO 50 % OFF',          // only the number changes; wording and spacing kept
  b: 'SUMMER FLASH SALE',       // the run IS the name
  c: '4 DAYS ONLY',
  d: 'CODE SUNNY30',
  e: 'Shop Now',                // untouched
  f: 'Shop The Sale',           // mentions a sale, is not the name
  g: 'EXTRA $75 OFF',           // no amounts in this brief, so untouched
  h: 'Sitewide, valid on orders of $300+',
  i: 'SUNNY30',                 // a bare code is the brief's, not the board's
};
for (const [k, v] of Object.entries(want))
  if (got[k] !== v) fail.push(`run ${k}: got "${got[k]}", wanted "${v}"`);

// Segments must still describe the characters, or the rebuild styles the wrong
// range and the lockup comes apart.
for (const c of spec.children.filter(c => c.type === 'TEXT')) {
  const joined = c.segments.map(s => s.characters).join('');
  if (joined !== c.characters)
    fail.push(`${c.id}: segments spell "${joined}" but the node says "${c.characters}"`);
  let at = 0;
  for (const s of c.segments) {
    if (s.start !== at || s.end !== at + s.characters.length)
      fail.push(`${c.id}: segment offsets are wrong at "${s.characters}"`);
    at = s.end;
  }
  const was = segsBefore[c.id];
  if (c.segments.length !== was.length)
    fail.push(`${c.id}: had ${was.length} styled run(s), now has ${c.segments.length} — `
      + 'the lockup was flattened');
  else if (c.segments.some((s, i) => s.fontSize !== was[i]))
    fail.push(`${c.id}: the styled runs changed size`);
}

// Photographs: the board's own bitmaps resolve only in the board's file, so the
// picture is replaced; the frame's own full-bleed fill is the paper texture and
// is left alone when the frame has imagery inside it.
const photo = spec.children.find(c => c.id === 'p1');
if (!photo.fills[0].imageHash.startsWith('SWAP:')) fail.push('the photograph was not replaced');
if (spec.fills[0].imageHash !== 'texture-hash') fail.push('the frame texture was replaced as if it were a photograph');
if (r.photos !== 1) fail.push(`${r.photos} photographs replaced, expected 1`);
if (r.texts !== 5) fail.push(`${r.texts} text runs rewritten, expected 5`);

// A spend-save brief rewrites the money, and knows which amount is which: the
// one after 'orders of' is the threshold, the headline one is the saving.
// Getting this wrong is what shipped a bump board's own numbers.
const ss = readBrief('Spend $500 Save $120 on full-price gear. Hero.');
if (ss.type !== 'spend-save') fail.push(`spend-save brief read as ${ss.type}`);
const sspec = board();
refill(sspec, ss, '', 's');
const sgot = Object.fromEntries(sspec.children.filter(c => c.type === 'TEXT').map(c => [c.id, c.characters]));
if (sgot.g !== 'EXTRA $120 OFF') fail.push(`money headline became "${sgot.g}", wanted "EXTRA $120 OFF"`);
if (sgot.h !== 'Sitewide, valid on orders of $500+')
  fail.push(`money threshold became "${sgot.h}", wanted the $500 spend`);

// A brief that names no code must not leave the board's own on the artwork.
const nocode = board();
refill(nocode, readBrief('Flash sale. Up to 40% off. Hero.'), '', 's');
const ngot = Object.fromEntries(nocode.children.filter(c => c.type === 'TEXT').map(c => [c.id, c.characters]));
if (/CHILLY20/.test(ngot.d) || /CHILLY20/.test(ngot.i))
  fail.push(`a brief with no code left the board's own: "${ngot.d}" / "${ngot.i}"`);
if (!/XXXXXX/.test(ngot.d)) fail.push(`an unsupplied code should be a visible blank, got "${ngot.d}"`);

// Removing the code takes the clause, not just the word. 'Extra 20% Off Select
// Fall Gear Use Code CHILLY20' was coming out as '...Select Fall Gear Use',
// which is a banner with a dangling verb on it.
{
  const noCode = readBrief('Bundle and save. Extra 20% off, applied in cart, no promo code required. Hero.');
  if (!noCode.noCode) fail.push('a brief saying no promo code required did not read as codeless');
  for (const [before, after] of [
    ['Extra 20% Off Select Fall Gear Use Code CHILLY20', 'Extra 20% Off Select Fall Gear'],
    ['Shop with code WINTER30 today', 'Shop today'],
    ['Extra 20% off, code CHILLY20', 'Extra 20% off'],
    ['CODE CHILLY20', ''],
  ]) {
    const got = rewrite(before, noCode);
    if (got !== after)
      fail.push(`codeless: ${JSON.stringify(before)} became ${JSON.stringify(got)}, `
        + `wanted ${JSON.stringify(after)}`);
  }
  // And a run with no code in it is left exactly as the board set it.
  for (const same of ['Shop Now', 'EXTRA 20% OFF', 'Free shipping over $200'])
    if (rewrite(same, noCode) !== same)
      fail.push(`codeless: ${JSON.stringify(same)} was changed to `
        + `${JSON.stringify(rewrite(same, noCode))} and holds no code`);
}

// A brief that says nothing about the numbers must not invent new ones.
const quiet = refill(board(), readBrief('Flash sale. Hero.'), '', 's');
if (quiet.texts > 2) fail.push(`a brief with no offer or duration rewrote ${quiet.texts} runs`);

// Frames are identified by size, since these boards do not name them usefully.
if (formatOf(1440, 920) !== 'hero-desktop') fail.push(`1440x920 read as ${formatOf(1440, 920)}`);
if (formatOf(1080, 1080) !== 'paid-social-1x1') fail.push(`1080x1080 read as ${formatOf(1080, 1080)}`);
if (formatOf(333, 777) !== null) fail.push('an unknown size was given a format anyway');

if (fail.length) { for (const f of fail) console.error('refill-check: ' + f); process.exit(1); }
console.log(`refill-check: ${r.texts} runs rewritten and 3 left alone, styled segments intact, `
  + `photograph swapped and the paper texture kept, sizes resolve to formats`);
