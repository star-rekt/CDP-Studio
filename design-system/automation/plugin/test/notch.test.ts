import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { notchPath } from '../src/campaign/exploration';

const nums = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number);
const pts = (d: string) => { const n = nums(d); return Array.from({ length: n.length / 2 }, (_, i) => [n[i * 2], n[i * 2 + 1]] as [number, number]); };

// A social lockup: urgency, a wide offer line, a code line, a CTA. Widths differ,
// which is the whole reason the notch cannot be a fixed path.
const LINES = [
  { x: 40, y: 250, width: 300, height: 30 },   // urgency, narrow
  { x: 40, y: 300, width: 600, height: 160 },  // offer, widest
  { x: 40, y: 500, width: 380, height: 50 },   // code
  { x: 40, y: 700, width: 420, height: 110 },  // CTA
];

describe('the notch is generated from the copy', () => {
  const d = notchPath(LINES, 1080, 1080, 24)!;

  it('produces a closed path', () => {
    expect(d).toMatch(/^M /);
    expect(d.trim().endsWith('Z')).toBe(true);
  });
  it('steps out furthest beside the widest line', () => {
    const xs = pts(d).map(p => p[0]);
    expect(Math.max(...xs)).toBe(1080);          // the photo still reaches the far edge
    expect(xs).toContain(664);                    // 40 + 600 + 24, the offer line
  });
  it('steps back in beside the narrower lines', () => {
    const xs = new Set(pts(d).map(p => p[0]));
    expect(xs.has(364)).toBe(true);               // 40 + 300 + 24, the urgency
    expect(xs.has(444)).toBe(true);               // 40 + 380 + 24, the code
  });
  it('changes when the copy changes, which a captured path cannot', () => {
    const narrower = notchPath(LINES.map(l => ({ ...l, width: l.width * 0.6 })), 1080, 1080, 24)!;
    expect(narrower).not.toBe(d);
    expect(Math.max(...pts(narrower).map(p => p[0]))).toBe(1080);
    expect(pts(narrower).map(p => p[0])).toContain(424);   // 40 + 360 + 24
  });
  it('merges two lines sharing a baseline into one step, taking the wider', () => {
    const twoUp = [
      { x: 40, y: 300, width: 200, height: 100 },
      { x: 260, y: 305, width: 300, height: 90 },
    ];
    const m = notchPath(twoUp, 1080, 1080, 20)!;
    const xs = pts(m).map(p => p[0]);
    expect(xs).toContain(580);                    // 260 + 300 + 20 wins
    expect(xs).not.toContain(260);
  });
  it('mirrors for copy on the right', () => {
    const right = notchPath([{ x: 600, y: 300, width: 400, height: 200 }], 1080, 1080, 20, 'right')!;
    const xs = pts(right).map(p => p[0]);
    expect(Math.min(...xs)).toBe(0);
    expect(xs).toContain(580);                    // 600 - 20
  });
  it('returns null when the copy never reaches the photograph', () => {
    expect(notchPath([], 1080, 1080, 20)).toBeNull();
    expect(notchPath([{ x: -200, y: 0, width: 100, height: 50 }], 1080, 1080, 20)).toBeNull();
  });
  it('stays inside the element even when the copy overruns it', () => {
    const over = notchPath([{ x: 40, y: -50, width: 3000, height: 2000 }], 1080, 1080, 20)!;
    for (const [x, y] of pts(over)) {
      expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1080);
      expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(1080);
    }
  });
});

// The interlock is only real if it happens after the copy is laid out, and only
// on the asset types the campaign outlines.
describe('the notch is cut from the copy that was actually set', () => {
  const replay = readFileSync(new URL('../src/main/replay.ts', import.meta.url), 'utf8');
  const exploration = readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');

  it('runs after the copy is placed, not before', () => {
    const tone = exploration.indexOf('setTone(content,markTone)');
    const notch = exploration.indexOf('notchAroundCopy(');
    expect(tone).toBeGreaterThan(-1);
    expect(notch).toBeGreaterThan(tone);
  });
  it('measures the laid-out text, not the reference copy rect', () => {
    expect(exploration).toMatch(/content\.findAll\(q=>q\.type==='TEXT'\)/);
    expect(exploration).toMatch(/absoluteRenderBounds\?\?q\.absoluteBoundingBox/);
  });
  it('only cuts where the campaign uses the device', () => {
    expect(exploration).toMatch(/bundle\.match\.asset\.signature/);
  });
  it('keeps the photograph if the cut fails rather than losing it', () => {
    expect(replay).toMatch(/catch\(e\)\{\/\* leave the rectangle in place/);
  });
  it('carries the accent border onto the cut shape', () => {
    expect(replay).toMatch(/if\(opts\.stroke\)\{v\.strokes=\[paint\(opts\.stroke\)\]/);
  });
});

// All three read off a three-reference run where "socials went crazy".
describe('notch replacement defects', () => {
  const replay = readFileSync(new URL('../src/main/replay.ts', import.meta.url), 'utf8');
  const finished = readFileSync(new URL('../src/main/finished-render.ts', import.meta.url), 'utf8');
  const exploration = readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');

  it('puts the re-cut photograph back at its original depth', () => {
    // appendChild put it on top of the copy it was cut to make room for.
    expect(replay).toMatch(/const at=frame\.children\.indexOf\(node\)/);
    expect(replay).toMatch(/frame\.insertChild\(at<0\?frame\.children\.length:at,v\)/);
  });
  it('clears the stroke createVector comes with', () => {
    // Every notched photograph was arriving with a black outline.
    expect(replay).toMatch(/else v\.strokes=\[\]/);
  });
  it('carries the original border when the element had one', () => {
    expect(replay).toMatch(/else if\(had\.length\)\{v\.strokes=node\.strokes/);
  });
  it('only takes a border from a device that is actually an outline', () => {
    for (const f of [finished, exploration])
      expect(f).toMatch(/dev&&dev\.path&&dev\.path\.length\?dev\.strokeColor:null/);
  });
  it('notches in both renderers, not just one', () => {
    expect(exploration).toMatch(/notchAroundCopy\(n,lines/);
    expect(finished).toMatch(/notchAroundCopy\(n,lines/);
  });
});
