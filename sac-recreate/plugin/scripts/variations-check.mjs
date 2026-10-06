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

if (fail.length) { for (const f of fail) console.error('variations-check: ' + f); process.exit(1); }
console.log(`variations-check: 3 variations each, accent spread over ${Object.keys(picked).length} `
  + `colours (${Object.entries(picked).map(([k, v]) => k + '×' + v).join(' ')}), `
  + `${PALE.length} unreadable refused, corners both ways, 4 pursuits stayed in cluster`);
