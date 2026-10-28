/** Smart placement's framing maths, checked without a browser or a model:
 *  the solver must land on Picture's exact crop maths, find the
 *  zero-zoom answer when one exists, pan a subject out from under the copy
 *  when it can, admit it when it can't (`clean: false`), and leave a
 *  centred lockup's copy where its designer put it.
 *
 *  Exits 1 and names every failure, the same contract every other
 *  `check:*` script keeps. */
import { project, solveFrame, intersect, isCentred, type FrameInput } from '../src/model/autoFrame.ts';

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

// 6. Centred lockups are left alone; off-centre ones may move.
expect(isCentred(400, 800, 0, 1200), 'a block centred on the canvas is centred');
expect(isCentred(372, 1132, 0, 1200) === false, 'Bump email 1 (card right of centre) is not centred');
expect(isCentred(36, 765, 0, 1200) === false, 'Bump email 3 (card on the left) is not centred');

if (faults.length) {
  console.error(`autoframe: ${faults.length} failure(s)\n - ${faults.join('\n - ')}`);
  process.exit(1);
}
console.log("autoframe clean: crop maths, zero-zoom, pan-out, impossible, keep boxes, two people, centred lockups");
