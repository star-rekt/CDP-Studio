/** Smart placement's framing maths, checked without a browser or a model:
 *  the solver must land on Picture's exact crop maths, find the
 *  zero-zoom answer when one exists, pan a subject out from under the copy
 *  when it can, admit it when it can't (`clean: false`), and leave a
 *  centred lockup's copy where its designer put it.
 *
 *  Exits 1 and names every failure, the same contract every other
 *  `check:*` script keeps. */
import { project, solveFrame, intersect, isCentred, composeCard, cardOptions, safeBand, MAX_ZOOM, type FrameInput } from '../src/model/autoFrame.ts';
import type { Box, Region } from '../src/model/analysePhoto.ts';

const faults: string[] = [];
const expect = (ok: boolean, what: string) => { if (!ok) faults.push(what); };
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

// 1. project() is Picture.tsx's crop maths: 2400x800 photo in a 1200x800 box
//    covers at 1x with 1200px of horizontal overflow; x=0 shows the left edge.
const wide: FrameInput = { natural: { w: 2400, h: 800 }, box: { w: 1200, h: 800 }, initialScale: 1,
  subject: [0, 0, 1, 1], keep: [], avoid: [] };
const left = project(wide, 1, 0, 50, [0, 0, 0.5, 1]);
expect(near(left.x, 0) && near(left.w, 1200) && near(left.h, 800), `project at x=0: ${JSON.stringify(left)}`);
const right = project(wide, 1, 100, 50, [0.5, 0, 0.5, 1]);
expect(near(right.x, 0), `project at x=100 should show the right half: ${JSON.stringify(right)}`);

// 2. Subject on the left, copy on the right: no zoom needed, and clear.
const easy = solveFrame({ natural: { w: 1200, h: 800 }, box: { w: 1200, h: 800 }, initialScale: 1,
  subject: [0.05, 0.3, 0.25, 0.4], keep: [], avoid: [{ x: 700, y: 200, w: 450, h: 400 }] });
expect(easy.clean && easy.scale === 1, `easy case should be clean at 1x: ${JSON.stringify(easy)}`);

// 3. Subject starts under the copy; the photo has room to pan it out.
const card = { x: 800, y: 150, w: 380, h: 500 };
const pan = solveFrame({ ...wide, subject: [0.6, 0.3, 0.2, 0.4], avoid: [card] });
const moved = project(wide, pan.scale, pan.x, pan.y, [0.6, 0.3, 0.2, 0.4]);
expect(pan.clean && intersect(moved, card) === 0, `subject should be panned clear of the card: ${JSON.stringify(pan)}`);

// 4. A subject filling the whole photo cannot be cleared: say so.
const full = solveFrame({ ...wide, natural: { w: 1200, h: 800 }, subject: [0, 0, 1, 1], avoid: [card] });
expect(!full.clean, `a full-frame subject must come back clean:false: ${JSON.stringify(full)}`);

// 5. A face (keep box) is never cropped off, even when that costs cleanliness.
const face = solveFrame({ ...wide, subject: [0.4, 0.2, 0.2, 0.5], keep: [[0.45, 0.2, 0.08, 0.12]], avoid: [card] });
const faceAt = project(wide, face.scale, face.x, face.y, [0.45, 0.2, 0.08, 0.12]);
expect(faceAt.x >= 0 && faceAt.x + faceAt.w <= 1200 && faceAt.y >= 0 && faceAt.y + faceAt.h <= 800,
  `a keep box must stay fully in frame: ${JSON.stringify(faceAt)}`);

// 5b. Two people at either edge with the copy between them: each is checked
//     on their own, so the empty gap between them is free for the copy.
const pair = solveFrame({ natural: { w: 1200, h: 800 }, box: { w: 1200, h: 800 }, initialScale: 1,
  subject: [0.05, 0.2, 0.9, 0.6], parts: [[0.05, 0.2, 0.15, 0.6], [0.8, 0.2, 0.15, 0.6]], keep: [],
  avoid: [{ x: 360, y: 200, w: 480, h: 400 }] });
expect(pair.clean && pair.scale === 1, `two people around the copy should be clean at 1x: ${JSON.stringify(pair)}`);

// 8. composeCard on the photo that went wrong in the Alpine20 session: a
//    hiker jumping, arms out, centred, in all three Bump email frames.
const hiker = { natural: { w: 3195, h: 2131 },
  regions: [{ kind: 'head', box: [0.567, 0.157, 0.045, 0.081] }, { kind: 'torso', box: [0.529, 0.219, 0.106, 0.191] },
    { kind: 'arms', box: [0.417, 0.116, 0.36, 0.157] }, { kind: 'legs', box: [0.532, 0.383, 0.069, 0.278] }] as Region[],
  people: [[0.417, 0.116, 0.36, 0.545]] as Box[] };
const frames = [
  { name: 'E2 EmailHero', w: 1200, h: 1125, initialScale: 1, card: { w: 972, h: 499, cx: 589, cy: 677 },
    obstacles: [{ x: 0, y: 0, w: 1200, h: 95 }, { x: 78, y: 990, w: 1044, h: 88 }] },
  { name: 'E3 Header3', w: 1200, h: 929, initialScale: 1, card: { w: 800, h: 400, cx: 401, cy: 412 },
    obstacles: [{ x: 0, y: 0, w: 1200, h: 95 }, { x: 78, y: 795, w: 1044, h: 88 }] },
  { name: 'E4 Header1', w: 1200, h: 826, initialScale: 1.13, card: { w: 824, h: 421, cx: 752, cy: 396 },
    obstacles: [{ x: 0, y: 0, w: 1200, h: 82 }, { x: 84, y: 707, w: 1032, h: 94 }] },
];
for (const f of frames) {
  const box = { w: f.w, h: f.h };
  const band = safeBand({ x: 0, y: 0, w: f.w, h: f.h }, f.obstacles);
  const options = cardOptions(f.card, band, f.obstacles, 'left');
  const t0 = performance.now();
  const c = composeCard({ ...hiker, box, initialScale: f.initialScale, band, obstacles: f.obstacles, options });
  const ms = Math.round(performance.now() - t0);
  if (!c) { faults.push(`${f.name}: no composition`); continue; }
  const fi = { natural: hiker.natural, box, initialScale: f.initialScale, subject: [0, 0, 1, 1] as Box, keep: [], avoid: [] };
  const zoom = f.initialScale * c.frame.scale;
  const head = project(fi, c.frame.scale, c.frame.x, c.frame.y, hiker.regions[0].box);
  const torso = project(fi, c.frame.scale, c.frame.x, c.frame.y, hiker.regions[1].box);
  const covers = [...c.option.rects, ...f.obstacles];
  console.log(`  ${f.name}: ${c.option.id} zoom ${zoom.toFixed(2)} tier ${c.tier}${c.tough ? ' (tough call)' : ''} ${ms}ms`);
  expect(zoom <= MAX_ZOOM + 1e-6 && zoom >= 1 - 1e-6, `${f.name}: zoom ${zoom} outside cover..${MAX_ZOOM}`);
  expect(head.x >= 0 && head.y >= 0 && head.x + head.w <= f.w && head.y + head.h <= f.h, `${f.name}: head out of frame`);
  expect(covers.every(r => intersect(r, head) === 0) && covers.every(r => intersect(r, torso) === 0),
    `${f.name}: head or torso covered by ${c.option.id}`);
  expect(c.option.size >= 0.7, `${f.name}: card below the 70% floor`);
  expect(c.tier <= 1 || c.tough, `${f.name}: arms/torso/head touched without a tough call (tier ${c.tier})`);
}

// 9. With the designer's crop fixed, only the copy moves: the frame comes
//    back exactly as given.
{
  const f = frames[2], box = { w: f.w, h: f.h };
  const band = safeBand({ x: 0, y: 0, w: f.w, h: f.h }, f.obstacles);
  const fixed = { x: 20, y: 40, scale: 1.1 };
  const c = composeCard({ ...hiker, box, initialScale: f.initialScale, band, obstacles: f.obstacles,
    options: cardOptions(f.card, band, f.obstacles, 'left'), fixed });
  expect(!!c && c.frame.x === 20 && c.frame.y === 40 && c.frame.scale === 1.1, `fixed crop must not move: ${JSON.stringify(c?.frame)}`);
}

// 6. Centred lockups are left alone; off-centre ones may move.
expect(isCentred(400, 800, 0, 1200), 'a block centred on the canvas is centred');
expect(isCentred(372, 1132, 0, 1200) === false, 'Bump email 1 (card right of centre) is not centred');
expect(isCentred(36, 765, 0, 1200) === false, 'Bump email 3 (card on the left) is not centred');

if (faults.length) {
  console.error(`autoframe: ${faults.length} failure(s)\n - ${faults.join('\n - ')}`);
  process.exit(1);
}
console.log("autoframe clean: crop maths, zero-zoom, pan-out, impossible, keep boxes, two people, hiker in E2/E3/E4, fixed crop, centred lockups");
