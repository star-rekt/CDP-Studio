/** Checks that relocated copy keeps the placement it was given.
 *
 *  The first version seated every block at its zone's leading corner, so six
 *  frames whose copy sat in six different places all reported the copy at
 *  2%, 2% afterwards -- "all texts kinda magnetically get pulled there". The
 *  zone says where type can go; it does not say the design had no opinion
 *  about alignment. This asserts both halves: blocks that differ end up
 *  differing, and a block too large to be a lockup is not moved at all.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';

const out = '/tmp/relocate-check.mjs';
execFileSync('npx', ['esbuild', 'src/relocate.ts', '--bundle', '--format=esm',
  '--outfile=' + out, '--log-level=warning'], { stdio: 'inherit' });
const { relocate, MAX_COPY_SHARE } = await import(out);
rmSync(out, { force: true });

const size = () => ({ width: 2400, height: 1600 });
const fail = [];

// Six blocks in six places. Corner-seating collapsed these onto one point.
const placed = [
  ['hero-a',   2880, 1200, { x: 0.42, y: 0.46, w: 0.31, h: 0.33 }],
  ['hero-b',   2880, 1200, { x: 0.05, y: 0.12, w: 0.30, h: 0.33 }],
  ['sq',       1080, 1080, { x: 0.04, y: 0.30, w: 0.48, h: 0.30 }],
  ['story',    1080, 1920, { x: 0.05, y: 0.62, w: 0.90, h: 0.26 }],
  ['four-five',1080, 1350, { x: 0.28, y: 0.59, w: 0.44, h: 0.22 }],
  ['tile',     1440,  480, { x: 0.60, y: 0.20, w: 0.35, h: 0.55 }],
].map(([n, w, h, c]) => ({ n, c, r: relocate(w, h, c, size, n) }));

const landed = placed.filter(p => p.r.best).map(p => p.r.best.target);
if (landed.length < 4) fail.push(`only ${landed.length} of 6 frames were offered a move`);
const spots = new Set(landed.map(t => `${t.x.toFixed(2)},${t.y.toFixed(2)}`));
if (spots.size < 4) fail.push(`6 distinct copy positions landed on ${spots.size} spot(s): ${[...spots]}`);

// Intent survives *within the zone*. Not within the frame: a zone on the right
// of the picture puts copy on the right whatever the block wanted, because that
// is the only part of that photograph that can carry type. What the seating
// controls is where in the zone the block sits, and that is what this reads --
// a left-set block should use none of the spare room, a centred one half of it,
// a right-set one all of it.
const end = (v) => v < 0.4 ? 0 : v > 0.6 ? 1 : 0.5;
for (const { n, c, r } of placed) {
  if (!r.best) continue;
  const margin = 0.02;
  for (const axis of ['x', 'y']) {
    const span = axis === 'x' ? 'w' : 'h';
    const room = r.best.inFrame[span] - c[span] - margin * 2;
    if (room < 0.05) continue;                       // no room, nothing to prove
    const want = end(c[axis] + c[span] / 2);
    const got = (r.best.target[axis] - r.best.inFrame[axis] - margin) / room;
    if (Math.abs(got - want) > 0.01)
      fail.push(`${n} ${axis}: block sits ${want} of the way along its zone, seated at `
        + `${got.toFixed(2)} with ${room.toFixed(2)} spare`);
  }
}

// A block most of the frame wide is not a lockup, and moving it is not a layout.
const huge = relocate(1080, 1080, { x: 0.02, y: 0.02, w: 0.96, h: 0.61 }, size, 'huge');
if (huge.best) fail.push('a copy block 96% of the frame wide was still relocated');
if (MAX_COPY_SHARE >= 1) fail.push('MAX_COPY_SHARE does not bound anything');

if (fail.length) { for (const f of fail) console.error('relocate-check: ' + f); process.exit(1); }
console.log(`relocate-check: ${landed.length} frames moved to ${spots.size} distinct positions, `
  + `oversized block refused`);
