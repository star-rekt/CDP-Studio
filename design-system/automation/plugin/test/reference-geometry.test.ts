import { it, expect, describe } from 'vitest';
import { layoutFromVariables } from '../src/campaign/exploration';

// SC26_0060 "Hero Launch" as measured from the designer's file: a top-left type
// banner and four tiles in an asymmetric grid at three different heights.
const SC26_0060 = {
  typeBlock: { x: 0.038, y: 0.064, w: 0.489, h: 0.344 },
  photos: [
    { x: 0.038, y: 0.473, w: 0.299, h: 0.485 },
    { x: 0.359, y: 0.311, w: 0.288, h: 0.647 },
    { x: 0.668, y: 0.311, w: 0.297, h: 0.332 },
    { x: 0.668, y: 0.676, w: 0.297, h: 0.282 },
  ],
  ground: { x: 0, y: 0, w: 1, h: 1 },
  radius: 13,
};
const REF_ASPECT = 1440 / 920;

describe('the designer board reproduces from its own variables', () => {
  const out = layoutFromVariables(SC26_0060, REF_ASPECT, 1440, 920);

  it('places the type where the designer placed it, not in a left column', () => {
    expect(out.copy.x).toBeCloseTo(54.7, 0);      // 0.038 * 1440
    expect(out.copy.y).toBeCloseTo(58.9, 0);      // a top banner, not full height
    expect(out.copy.height / 920).toBeLessThan(0.4);
  });
  it('reproduces all four tiles at their own sizes and heights', () => {
    expect(out.photos).toHaveLength(4);
    expect(out.reflowed).toBe(false);
    const ys = out.photos.map(p => Math.round(p.y));
    expect(new Set(ys).size).toBe(3);             // three distinct rows, as drawn
    expect(Math.round(out.photos[1].height)).toBe(595);   // the tall centre tile
    expect(Math.round(out.photos[2].height)).toBe(305);   // not the same height
  });
  it('keeps a tile under the type block, which a left-column recipe cannot', () => {
    const under = out.photos.find(p => p.y > out.copy.y + out.copy.height && p.x < 1440 * 0.35);
    expect(under).toBeTruthy();
  });
  it('carries the ground and the corner radius through', () => {
    expect(out.ground).toEqual({ x: 0, y: 0, width: 1440, height: 920 });
    expect(out.radius).toBe(13);
  });
  it('reproduces every rectangle to within a pixel', () => {
    for (const [i, p] of SC26_0060.photos.entries()) {
      expect(Math.abs(out.photos[i].x - p.x * 1440)).toBeLessThan(1);
      expect(Math.abs(out.photos[i].y - p.y * 920)).toBeLessThan(1);
      expect(Math.abs(out.photos[i].width - p.w * 1440)).toBeLessThan(1);
      expect(Math.abs(out.photos[i].height - p.h * 920)).toBeLessThan(1);
    }
  });
});

describe('a different frame shape', () => {
  it('re-flows rather than stretching, and says it did', () => {
    const sq = layoutFromVariables(SC26_0060, REF_ASPECT, 1080, 1080);
    expect(sq.reflowed).toBe(true);
    expect(sq.note).toMatch(/re-flowed/);
    expect(sq.photos).toHaveLength(4);
  });
  it('transfers directly when the shape matches', () => {
    expect(layoutFromVariables(SC26_0060, REF_ASPECT, 1200, 767).reflowed).toBe(false);
  });
  it('still returns a usable frame from a reference with no tiles', () => {
    const bare = layoutFromVariables({ typeBlock: null, photos: [], ground: null, radius: null }, 1.5, 1440, 920);
    expect(bare.copy.width).toBeGreaterThan(0);
    expect(bare.photos).toEqual([]);
  });
});
