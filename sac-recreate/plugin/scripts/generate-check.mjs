/** Checks that a frame built from a brief is geometrically sound.
 *
 *  The generator does not draw -- it emits a NodeSpec that rebuild.ts draws --
 *  so everything that can be wrong about where things sit is visible here,
 *  without Figma. What it looks like still needs eyes; what it CANNOT be is
 *  off the frame, on top of itself, or empty.
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const out = '/tmp/generate-check.mjs';
execFileSync('npx', ['esbuild', 'src/entry-check.ts', '--bundle', '--format=esm',
  '--outfile=' + out, '--log-level=warning'], { stdio: 'inherit' });
const { readBrief, matchBoard, generate, BOARDS } = await import(out);
rmSync(out, { force: true });

const FONT = { family: 'Inter', style: 'Bold' };
const fail = [];
const BRIEFS = [
  'Spring Flash Sale. Up To 70% Off. 3 days only. Hero, square, 4:5 and story.',
  'Wk35-36 Bump. Extra 20% off with code CHILLY20. 4 days only. HP hero, CPLP tiles, square, 4:5 and story.',
  'Memorial Day Sale. Up to 50% off sitewide. Hero and square.',
  'We need creative for the April sale.',
];

let frames = 0, texts = 0;
for (const text of BRIEFS) {
  const brief = readBrief(text);
  const match = matchBoard(brief);
  let any = false;
  for (const format of brief.formats) {
    const g = generate(brief, match.board, format, FONT, '', 'seed');
    if (!g) continue;
    any = true; frames++;
    const f = g.spec;
    const label = `${brief.type}/${format}`;

    if (!(f.w > 0 && f.h > 0)) fail.push(`${label}: frame is ${f.w}x${f.h}`);
    if (!f.fills?.length) fail.push(`${label}: frame has no ground`);
    const kids = f.children ?? [];
    if (!kids.length) fail.push(`${label}: frame has no children at all`);

    for (const k of kids) {
      if (!(k.w > 0 && k.h > 0)) fail.push(`${label}: ${k.name} is ${k.w}x${k.h}`);
      // A little tolerance: reference rects are rounded to 3 decimals.
      const slack = 2;
      if (k.x < -slack || k.y < -slack || k.x + k.w > f.w + slack || k.y + k.h > f.h + slack)
        fail.push(`${label}: ${k.name} at ${Math.round(k.x)},${Math.round(k.y)} `
          + `${Math.round(k.w)}x${Math.round(k.h)} falls outside the ${f.w}x${f.h} frame`);
      if (k.type === 'TEXT') {
        texts++;
        if (!(k.characters || '').trim()) fail.push(`${label}: an empty text node was emitted`);
        const seg = (k.segments || [])[0];
        if (!seg) fail.push(`${label}: ${k.name} has no styling segment`);
        else {
          if (!(seg.fontSize > 0)) fail.push(`${label}: ${k.name} font size ${seg.fontSize}`);
          if (seg.fontSize > f.h) fail.push(`${label}: ${k.name} is ${Math.round(seg.fontSize)}px on a ${f.h}px frame`);
          if (seg.characters !== k.characters)
            fail.push(`${label}: ${k.name} segment text disagrees with the node's`);
        }
      }
    }

    // The copy must land inside the block the reference recorded, not merely
    // inside the frame — putting type where the design never had any is the
    // failure this whole approach exists to avoid.
    const asset = match.board.assets.find(a => a.format === format && a.copy?.rect);
    const lines = kids.filter(k => k.type === 'TEXT');
    if (asset && lines.length) {
      const [cx, cy, cw, ch] = asset.copy.rect;
      const bx = cx * f.w - 2, by = cy * f.h - 2;
      const bw = cw * f.w + 4, bh = ch * f.h + 4;
      for (const l of lines)
        if (l.x < bx || l.x + l.w > bx + bw || l.y < by || l.y + l.h > by + bh)
          fail.push(`${label}: copy line "${l.name}" escapes the recorded copy block`);
    }

    // Lines must not sit on top of each other.
    const sorted = lines.slice().sort((a, b) => a.y - b.y);
    for (let i = 1; i < sorted.length; i++)
      if (sorted[i].y < sorted[i - 1].y + sorted[i - 1].h - 1)
        fail.push(`${label}: "${sorted[i].name}" overlaps "${sorted[i - 1].name}"`);

    // The brief's words must actually appear.
    const words = lines.map(l => l.characters).join(' ');
    if (brief.offer && !words.includes(brief.offer))
      fail.push(`${label}: the offer "${brief.offer}" is not on the frame`);
  }
  if (!any) fail.push(`"${text.slice(0, 32)}…" produced no frames at all`);
}

if (fail.length) {
  for (const f of fail.slice(0, 14)) console.error('generate-check: ' + f);
  if (fail.length > 14) console.error(`generate-check: …and ${fail.length - 14} more`);
  process.exit(1);
}
console.log(`generate-check: ${BRIEFS.length} briefs built ${frames} frames and ${texts} copy lines; `
  + `every child inside its frame, every line inside the recorded copy block, none overlapping`);
