import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { replayElements } from '../src/campaign/exploration';

// SC26_0060 paid social 1x1, exactly as measured. Two outlined vectors and a
// solid plate. The test never says what they are, because the code never asks.
const el = (o: Partial<Parameters<typeof replayElements>[0][0]>) => ({
  x: 0, y: 0, w: 1, h: 1, kind: 'vector' as const, path: null,
  fill: 'none' as const, fillColor: null, strokeColor: null, strokeW: null,
  strokeAlign: null, radius: null, holdsText: false, coversFrame: false, z: 0, ...o,
});
const PATH = [{ windingRule: 'NONE', data: 'M0 24L0 0L40 0L40 12L64 12L64 24Z' }];
const MEASURED = [
  el({ z: 0, x: .028, y: .025, w: .947, h: .951, fill: 'image', strokeColor: '#79ac41', strokeW: .006, strokeAlign: 'CENTER', path: PATH, coversFrame: false }),
  el({ z: 1, x: .426, y: .233, w: .529, h: .533, fill: 'none', strokeColor: '#79ac41', strokeW: .011, strokeAlign: 'CENTER', path: PATH }),
  el({ z: 2, x: .046, y: .662, w: .402, h: .103, kind: 'frame', fill: 'solid', fillColor: '#333333', holdsText: true }),
];

describe('a reference element replays without being recognised', () => {
  const out = replayElements(MEASURED, 1080, 1080);

  it('copies each outline verbatim', () => {
    expect(out[0].path).toEqual(PATH);
    expect(out[1].path).toEqual(PATH);
  });
  it('scales stroke weight with the frame rather than fixing pixels', () => {
    expect(out[0].strokeWeight).toBeCloseTo(6.13, 1);            // .006 * 1022
    const small = replayElements(MEASURED, 375, 375);
    expect(small[0].strokeWeight).toBeCloseTo(2.13, 1);          // same edge, smaller board
    expect(small[0].strokeWeight! / out[0].strokeWeight!).toBeCloseTo(375 / 1080, 2);
  });
  it('carries the border colour through from the board, not from a constant', () => {
    expect(out.map(e => e.strokeColor)).toEqual(['#79ac41', '#79ac41']);
  });
  it('keeps fills as the board had them', () => {
    expect(out[0].fill).toBe('image');
    expect(out[1].fill).toBe('none');
  });
  it('replays back to front so an overlay stays on top', () => {
    expect(out.map(e => Math.round(e.box.y))).toEqual([27, 252]);
  });
  it('drops the reference own small text plate, which the renderer supplies', () => {
    // A 0.402 x 0.103 solid holding text is a CTA plate. Replaying it left an
    // empty dark rectangle over the copy while the real button sat elsewhere.
    expect(out.some(e => e.fillColor === '#333333')).toBe(false);
  });
  it('drops an image nested inside another image, which is a mask duplicate', () => {
    const outer = el({ z: 0, x: .028, y: .025, w: .947, h: .951, fill: 'image' });
    const inner = el({ z: 1, x: .426, y: .233, w: .529, h: .533, fill: 'image' });
    const r = replayElements([outer, inner], 1080, 1080);
    expect(r).toHaveLength(1);
    expect(Math.round(r[0].box.width)).toBe(1023);
  });
  it('marks the element the copy sits on, whatever shape it is', () => {
    // A large text-bearing field is kept and flagged; only small plates go.
    const field = replayElements([el({ x: .02, y: .02, w: .6, h: .8, fill: 'solid', fillColor: '#f5ebdf', holdsText: true })], 1080, 1080);
    expect(field).toHaveLength(1);
    expect(field[0].holdsText).toBe(true);
    expect(out[0].holdsText).toBe(false);
  });
  it('a never-before-seen outline needs no new code', () => {
    const odd = [el({ path: [{ windingRule: 'EVENODD', data: 'M0 0L9 0L9 9Z' }], fill: 'solid', fillColor: '#abcdef', strokeW: .02, strokeColor: '#123456' })];
    const r = replayElements(odd, 600, 600);
    expect(r[0].path![0].data).toBe('M0 0L9 0L9 9Z');
    expect(r[0].strokeWeight).toBeCloseTo(12, 1);
  });
});

describe('no device is hardcoded on the reference path', () => {
  const read = (p: string) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  // Scoped to the code a reference flows through. The legacy seeded recipes in
  // the same file still name their own devices ('paper-split', a Stepped photo
  // shape); those are the ungrounded fallback and are meant to be replaced, not
  // consulted when a reference exists.
  const replay = read('src/campaign/exploration.ts').split('export function replayElements')[1] ?? '';
  const capture = read('src/campaign/board-measure.ts').split('const elements: ElementVar[]')[1]?.split('const known')[0] ?? '';
  it('the replay names no device and no brand colour', () => {
    expect(replay.length).toBeGreaterThan(200);
    expect(replay).not.toMatch(/stepped|collage|ribbon|torn|79ac41|f14222|d79503/i);
  });
  it('the element capture names no device and no brand colour', () => {
    expect(capture.length).toBeGreaterThan(200);
    expect(capture).not.toMatch(/stepped|collage|ribbon|torn|79ac41|f14222|d79503/i);
  });
  it('the replay branches on nothing but appearance', () => {
    // It may test fill/stroke/path, never a named shape or role.
    // 'left'/'right' are geometry, not device names.
    expect(replay).not.toMatch(/===\s*['"](?!image|solid|gradient|none|vector|rect|frame|left|right)/);
  });
});

// The bug that made three earlier attempts look like nothing had changed was
// wiring into a renderer nothing calls. These assert the replay is reached.
describe('the replay is reached by the live renderer', () => {
  const finished = readFileSync(new URL('../src/main/finished-render.ts', import.meta.url), 'utf8');
  it('finishedHero replays a reference board element set', () => {
    expect(finished).toMatch(/replayElements\(bundle/);
    expect(finished).toMatch(/await replayOnto\(/);
  });
  it('the seeded recipes only run when there are no elements to replay', () => {
    const branch = finished.split('const els=')[1]?.split('const target=')[0] ?? '';
    expect(branch).toMatch(/else if\(direction===0\)/);
  });
  it('copy is placed on the element the reference put it on', () => {
    expect(finished).toMatch(/copyHost\?/);
  });
  // One shared implementation in replay.ts, used by both hero renderers.
  const replay = readFileSync(new URL('../src/main/replay.ts', import.meta.url), 'utf8');
  const exploration = readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');
  it('the replay builds vectors from the copied path', () => {
    expect(replay).toMatch(/v\.vectorPaths=\(e\.path/);
  });
  it('captured colours are snapped to the brand palette', () => {
    expect(replay).toMatch(/export function onPalette/);
    expect(replay).toMatch(/onPalette\(e\.strokeColor\)/);
  });
  it('a single element that will not draw cannot abort the build', () => {
    expect(replay).toMatch(/try\{/);
    expect(replay).toMatch(/skipped\.push\(/);
    expect(replay).toMatch(/return \{copyHost:[\s\S]*?skipped\}/);
  });
  it('rejects a path Figma cannot parse before handing it over', () => {
    expect(replay).toMatch(/\/\^\[Mm\]\//);
  });
  it('both hero renderers use the one shared replay', () => {
    expect(finished).toMatch(/import \{replayOnto(,\s*\w+)*\} from '\.\/replay'/);
    expect(exploration).toMatch(/import \{replayOnto(,\s*\w+)*\} from '\.\/replay'/);
    expect(exploration).toMatch(/await replayOnto\(/);
  });
});

// Each of these was a real defect on a generated board, not a hypothetical.
describe('defects found on generated boards', () => {
  const measure = readFileSync(new URL('../src/campaign/board-measure.ts', import.meta.url), 'utf8');
  const replay = readFileSync(new URL('../src/main/replay.ts', import.meta.url), 'utf8');
  const exploration = readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');
  const finished = readFileSync(new URL('../src/main/finished-render.ts', import.meta.url), 'utf8');

  it('an element on a colour backing is still recorded as imagery', () => {
    // fills[0] was the backing, so every tile recorded as 'solid' and drew blank.
    expect(measure).toMatch(/all\.find\(x => x\.type === "IMAGE"\)/);
  });
  it('a copy field must be large enough to hold a lockup', () => {
    // The smallest text-bearing element is the CTA plate; the offer was being
    // squeezed into a 323x96 button.
    expect(replay).toMatch(/frameArea\*0\.10/);
    expect(replay).toMatch(/b\.box\.width\*b\.box\.height-a\.box\.width\*a\.box\.height/);
  });
  it('no scrim or seeded decoration is added over a replayed board', () => {
    expect(exploration).toMatch(/if\(!replay&&bundle/);
    expect(exploration).toMatch(/s\.level===2&&!replay/);
  });
  it('the copy goes in the measured type block when there is one', () => {
    for (const f of [exploration, finished]) expect(f).toMatch(/vars\.typeBlock/);
  });
});

// Under a reference the seeded guide's recipe never runs, so none of its
// decisions or complaints should reach the board or the report.
describe('the seeded path stays out of the way of a reference', () => {
  const src = readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');
  it('does not report unmet guide requests for a recipe that never ran', () => {
    expect(src).toMatch(/if\(unmet\.length&&!replay\)recordUnmet/);
  });
  it('adds no seeded emphasis mark over a replayed composition', () => {
    expect(src).toMatch(/const emphasise=!replay&&/);
  });
  it('takes the accent hue from the reference, not a seed hash', () => {
    expect(src).toMatch(/bundle\.accent==='#79ac41'/);
    expect(src).toMatch(/refTone&&markOptions\.includes\(refTone\)/);
  });
  it('sets type colour from what the copy sits on', () => {
    expect(src).toMatch(/const onDark=/);
    expect(src).toMatch(/replay\?\(onDark\?'Cream':'Ink'\)/);
  });
  it('suppresses the paper backing and the scrim as well', () => {
    expect(src).toMatch(/s\.level===2&&!replay/);
    expect(src).toMatch(/if\(!replay&&bundle/);
  });
});

// All three were read off a generated board's own diagnostics.
describe('paint handling defects', () => {
  const replay = readFileSync(new URL('../src/main/replay.ts', import.meta.url), 'utf8');
  it('takes one photograph per element, not the carrier whole stack', () => {
    // 'SOLID + IMAGE + IMAGE + IMAGE + IMAGE' on every tile, all identical.
    expect(replay).toMatch(/\[\.\.\.stack\]\.reverse\(\)\.find\(f=>f\.type==='IMAGE'\)/);
  });
  it('survives a crop paint with no transform instead of throwing', () => {
    // skipped: 'element 1440x920: crop is not initialized'
    expect(replay).toMatch(/scaleMode==='CROP'&&!img\.imageTransform/);
    expect(replay).toMatch(/scaleMode:'FILL'/);
  });
  it('only corrects a near-miss colour, never substitutes one', () => {
    // dist <= 60 snapped a captured fill to navy.
    expect(replay).toMatch(/dist<=12\?best:hex/);
  });
});

// "crop is not initialized" was a temporal-dead-zone error on the renderer's
// own const, reported by Figma as if it were a paint problem. Five rounds were
// spent on image paints because of it.
describe('declaration order in the hero renderers', () => {
  const src = readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');
  it('the replay runs after every value it reads is declared', () => {
    const cropAt = src.indexOf('const crop:CropRequest=');
    const replayAt = src.indexOf('await replayOnto(');
    expect(cropAt).toBeGreaterThan(-1);
    expect(replayAt).toBeGreaterThan(cropAt);
  });
  it('the frame exists before anything is appended to it', () => {
    const frameAt = src.indexOf('const n=frame(parent');
    expect(frameAt).toBeGreaterThan(-1);
    expect(src.indexOf('await replayOnto(')).toBeGreaterThan(frameAt);
  });
});

// Read off a generated board: four different photographs all centre-cropped,
// a headline on top of full-bleed imagery, and a lockup centred above a
// flush-left caption.
describe('board review defects', () => {
  const replay = readFileSync(new URL('../src/main/replay.ts', import.meta.url), 'utf8');
  const finished = readFileSync(new URL('../src/main/finished-render.ts', import.meta.url), 'utf8');
  const exploration = readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');

  it('pans each element to a different part of its source', () => {
    expect(replay).toMatch(/const spread=\[\[0\.5,0\.42\]/);
    expect(replay).toMatch(/spread\[\(imageIndex-1\)%spread\.length\]/);
  });
  it('keeps a full-frame image element as a ground, not a hero photo', () => {
    expect(replay).toMatch(/e\.fill==='image'&&e\.coversFrame/);
    expect(replay).toMatch(/Reference ground/);
  });
  it('sets the lockup flush to the type block unless the asset centres it', () => {
    // Alignment is stated per asset type: hero and social flush left, GT/CB/CPLP centred.
    // Asserted as behaviour, not as one expression: the flush rule now lives in
    // a place() helper so it can be RE-APPLIED after the cap-height rescale.
    // Pinning the old inline string missed the real requirement, which is that
    // nothing re-centres the lockup after it is placed.
    expect(finished).toMatch(/const centred=.*ma\.align==='centre'/);
    expect(finished).toMatch(/const place=\(\)=>\{lockup\.x=centred\?/);
    expect(exploration).toMatch(/content\.x=\(replay&&!centred\)\?box\.x:/);
    // The rescale must be followed by a re-place in both renderers, or the
    // enlarged lockup keeps the centred x it was given before scaling.
    for (const src of [finished, exploration])
      expect(src).toMatch(/rescale\(\w+\.applied\);place\(\)/);
  });
});

describe('type colour follows what is under the copy', () => {
  const src = readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');
  it('measures overlap between the type block and imagery', () => {
    // Keying off the host element missed copy sitting over a photo that is not
    // its container -- the illegible negative-space text.
    expect(src).toMatch(/const coverage=/);
    expect(src).toMatch(/coverage>0\.3\|\|groundDark/);
  });
  it('treats a dark or photographic ground as dark too', () => {
    expect(src).toMatch(/groundEl\.fill==='image'\|\|groundEl\.fillColor===C\.ink/);
  });
});

// Grounding on SC26_0021 produced 53 elements: a wordmark's letterforms, each
// a 16x16 to 26x38 white vector, scattered across the board.
describe('logo and wordmark debris', () => {
  const debris = Array.from({ length: 40 }, (_, i) =>
    el({ z: i, x: .7 + (i % 8) * .02, y: .1 + Math.floor(i / 8) * .02, w: .018, h: .04,
      fill: 'solid', fillColor: '#ffffff' }));
  const structure = [
    el({ z: 90, x: 0, y: 0, w: 1, h: 1, fill: 'image', coversFrame: true }),
    el({ z: 91, x: .05, y: .5, w: .3, h: .45, fill: 'image' }),
    el({ z: 92, x: .4, y: .3, w: .28, h: .6, fill: 'image' }),
  ];

  it('drops elements too small to be structure', () => {
    const out = replayElements([...debris, ...structure], 1440, 920);
    expect(out.length).toBeLessThanOrEqual(12);
    expect(out.every(e => e.box.width * e.box.height > 1440 * 920 * 0.003)).toBe(true);
  });
  it('keeps the largest elements when a board has too many', () => {
    const out = replayElements([...debris, ...structure], 1440, 920);
    expect(out.some(e => e.coversFrame)).toBe(true);
    expect(out.filter(e => e.fill === 'image').length).toBeGreaterThanOrEqual(2);
  });
});

describe('a full-bleed board keeps its photograph', () => {
  const src = readFileSync(new URL('../src/main/replay.ts', import.meta.url), 'utf8');
  it('only treats a full-frame image as a surface when tiles exist', () => {
    // SC26_0058 is full-bleed: its photograph IS the full-frame element, and
    // substituting cream removed the background from every frame.
    expect(src).toMatch(/const hasTiles=els\.some/);
    expect(src).toMatch(/e\.coversFrame&&hasTiles/);
  });
});
