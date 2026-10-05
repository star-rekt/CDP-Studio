import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { groundedRegions } from '../src/campaign/exploration';
import { Grounding } from '../src/campaign/grounding';
import type { BoardMeasure, ReferenceBoards } from '../src/campaign/board-measure';

const board = (o: Partial<BoardMeasure>): BoardMeasure => ({
  n: 'b', s: [1440, 920], cb: true, ov: 0, a: 'collage', capH: 0.072, bw: 0.49, mg: 0.038,
  cs: 'L', lk: [], lv: 'B-stacked-prefix', gr: 0, pc: 1, ic: 5, rad: 13,
  cr: [[0.8, 0.77, 0.5, 0.5]], ac: '#f14222', aa: 0.006, pl: [], tc: 4, ...o,
});
const W = 1440, H = 920;

describe('archetype drives the composition', () => {
  it('full-bleed puts the photograph under the whole frame', () => {
    const r = groundedRegions('full-bleed-subject-opposite', 'L', W, H);
    expect(r.fullBleed).toBe(true);
    expect(r.photos).toHaveLength(1);
    expect(r.photos[0]).toEqual({ x: 0, y: 0, width: W, height: H });
  });
  it('puts the type in the half opposite the subject, and mirrors on copySide', () => {
    const l = groundedRegions('full-bleed-subject-opposite', 'L', W, H);
    const r = groundedRegions('full-bleed-subject-opposite', 'R', W, H);
    expect(l.copy.x).toBeLessThan(W / 2);
    expect(r.copy.x).toBeGreaterThan(W / 2);
    expect(l.copy.x + l.copy.width).toBeLessThan(W / 2 + 1);   // leaves the other half empty
  });
  it('collage tiles a column beside the copy, not over it', () => {
    const r = groundedRegions('collage', 'L', W, H);
    expect(r.photos.length).toBeGreaterThanOrEqual(3);
    for (const p of r.photos) expect(p.x).toBeGreaterThanOrEqual(r.copy.x + r.copy.width - 1);
  });
  it('band runs photography across the foot', () => {
    const r = groundedRegions('band', 'L', W, H);
    expect(r.photos[0].width).toBe(W);
    expect(r.photos[0].y).toBeGreaterThan(H / 2);
  });
  it('flat field has no photography at all', () => {
    expect(groundedRegions('flat-field-grain-type', 'L', W, H).photos).toEqual([]);
  });
  it('an archetype it has never seen still returns a usable frame', () => {
    expect(groundedRegions('invented', 'L', W, H).copy.width).toBeGreaterThan(0);
  });
});

describe('a reference changes what gets composed', () => {
  const fullBleed: ReferenceBoards = { fileKey: 'A', name: 'SC26_0058', scanned: 1,
    boards: [board({ a: 'full-bleed-subject-opposite', cs: 'R', capH: 0.163, pc: 1, ic: 2 })] };
  const collage: ReferenceBoards = { fileKey: 'B', name: 'SC26_0060', scanned: 1,
    boards: [board({ a: 'collage', cs: 'L', capH: 0.072 })] };

  it('a full-bleed reference produces a full-bleed layout', () => {
    const b = new Grounding('bump', [fullBleed]).bundles(1, [W, H])[0];
    expect(b.archetype).toBe('full-bleed-subject-opposite');
    expect(groundedRegions(b.archetype, b.copySide, W, H).fullBleed).toBe(true);
  });
  it('a collage reference produces a tiled layout, not a full bleed', () => {
    const b = new Grounding('bump', [collage]).bundles(1, [W, H])[0];
    expect(b.archetype).toBe('collage');
    expect(groundedRegions(b.archetype, b.copySide, W, H).fullBleed).toBe(false);
  });
  it('carries the reference cap height, so the offer scale follows the board', () => {
    expect(new Grounding('bump', [fullBleed]).bundles(1, [W, H])[0].capHeight).toBeCloseTo(0.163, 3);
    expect(new Grounding('bump', [collage]).bundles(1, [W, H])[0].capHeight).toBeCloseTo(0.072, 3);
  });
});

// The bug that made every earlier attempt look like nothing had changed: the
// grounding was wired into a renderer that render.ts never calls.
describe('the grounding reaches the renderer that actually runs', () => {
  const src = readFileSync(new URL('../src/main/render.ts', import.meta.url), 'utf8');
  const finished = readFileSync(new URL('../src/main/finished-render.ts', import.meta.url), 'utf8');
  it('render.ts builds heroes with finishedHero', () => {
    expect(src).toMatch(/finishedHero/);
  });
  it('finishedHero consults the grounding for its recipe and regions', () => {
    expect(finished).toMatch(/grounding\(\)/);
    expect(finished).toMatch(/groundedRegions/);
    expect(finished).toMatch(/archetypeDirection/);
  });
  it('every hero renderer render.ts reaches is grounded', () => {
    for (const fn of ['finishedHero', 'explorationHero']) {
      const file = fn === 'finishedHero' ? finished
        : readFileSync(new URL('../src/main/exploration-render.ts', import.meta.url), 'utf8');
      expect(file, fn + ' must read the grounding').toMatch(/groundedRegions/);
    }
  });
});
