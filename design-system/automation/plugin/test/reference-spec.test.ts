import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { findSpec, specCoverage, fingerprintOf, type SpecIndex } from '../src/campaign/reference-spec';
import { elementsFromSpec } from '../src/campaign/grounding';

const index = JSON.parse(readFileSync(new URL('../src/campaign/reference-specs.json', import.meta.url), 'utf8')) as SpecIndex;

describe('the cached interpretations', () => {
  it('are present and versioned', () => {
    expect(index.schemaVersion).toBe(1);
    expect(index.specs.length).toBeGreaterThan(0);
  });
  it('name a role for every element, which is the whole point', () => {
    const roles = new Set(index.specs.flatMap(s => s.elements.map(e => e.role)));
    for (const r of roles) expect(['photo-bleed', 'texture', 'photo-tile', 'copy-field', 'accent-field', 'plate']).toContain(r);
  });
  it('record what was left out and why, rather than dropping it silently', () => {
    for (const s of index.specs) {
      expect(s.ignored.length).toBeGreaterThan(0);
      for (const i of s.ignored) expect(i.why.length).toBeGreaterThan(8);
    }
  });
  it('carry a fingerprint so an edited board is detectable', () => {
    for (const s of index.specs) expect(s.fingerprint).toMatch(/^[0-9a-f]+$/);
    expect(fingerprintOf(12, [[0, 0, 1, 1]])).not.toBe(fingerprintOf(13, [[0, 0, 1, 1]]));
  });
});

describe('lookup', () => {
  it('finds a spec by file key', () => {
    expect(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ')!.board).toMatch(/SC26_0060/);
  });
  it('prefers the exact board when the link carries a node id', () => {
    expect(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', '22:2509')!.size).toEqual([1080, 1080]);
  });
  it('falls back to the richest board for a bare file link', () => {
    expect(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', null)!.elements.length).toBe(4);
  });
  it('returns nothing for an uninterpreted reference rather than guessing', () => {
    expect(findSpec(index, 'NotInterpretedYet000000')).toBeUndefined();
  });
  it('reports which references are interpreted and which are missing', () => {
    const c = specCoverage(index, ['6Bw7kac1iMSRaZLlNnPCeZ', 'QKGwnY2Wywxvv5viQZcN7n']);
    expect(c.interpreted).toContain('6Bw7kac1iMSRaZLlNnPCeZ');
    expect(c.missing).toContain('QKGwnY2Wywxvv5viQZcN7n');
  });
});

describe('a spec drives the drawing', () => {
  const hero = findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', '83:5675')!;
  const els = elementsFromSpec(hero, 1440, 920);

  it('puts the ground first and marks it a texture, not a photograph', () => {
    expect(els[0].role).toBe('texture');
    expect(els[0].fill).toBe('solid');
    expect(els[0].coversFrame).toBe(true);
  });
  it('reproduces the four tiles at the designer geometry', () => {
    const tiles = els.filter(e => e.role === 'photo-tile');
    expect(tiles).toHaveLength(4);
    expect(Math.round(tiles[0].box.width)).toBe(431);
    expect(Math.round(tiles[1].box.height)).toBe(595);
    expect(new Set(tiles.map(t => Math.round(t.box.y))).size).toBe(3);
  });
  it('carries the outlined photograph on the social board with its border', () => {
    const social = elementsFromSpec(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', '22:2509')!, 1080, 1080);
    const photo = social.find(e => e.role === 'photo-bleed')!;
    expect(photo.strokeColor).toBe('#79AC41');
    expect(photo.strokeWeight).toBeCloseTo(6.13, 1);
  });
  it('contains no plate, wordmark or duplicate for the renderer to filter', () => {
    expect(els.every(e => e.role !== 'plate')).toBe(true);
    expect(els).toHaveLength(5);
  });
});

// The step cut vanished because a bare file link always returned the 1440x920
// collage board, whose tiles are plain rectangles.
describe('the campaign signature device', () => {
  const sig = index.specs[0].signature!;
  it('is recorded with its own path and native size', () => {
    expect(sig.path[0].data).toMatch(/^M 0 0 L 0 54\.8/);
    expect(sig.nativeSize).toEqual([618, 623]);
    expect(sig.strokeColor).toBe('#79AC41');
  });
  it('says where it was observed and why it carries', () => {
    expect(sig.observedOn.length).toBeGreaterThan(1);
    expect(sig.why).toMatch(/signature/i);
  });
  it('reaches the dominant image on a board drawn with plain tiles', () => {
    const els = elementsFromSpec(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', '83:5675')!, 1440, 920);
    const outlined = els.filter(e => e.path && e.path.length);
    expect(outlined).toHaveLength(1);
    // The tall centre tile is the largest, so it takes the device.
    expect(Math.round(outlined[0].box.height)).toBe(595);
    expect(outlined[0].strokeColor).toBe('#79AC41');
  });
  it('applies once, not to every tile', () => {
    const els = elementsFromSpec(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', '83:5675')!, 1440, 920);
    expect(els.filter(e => e.strokeColor).length).toBe(1);
  });
  it('never overwrites an element that states its own treatment', () => {
    const social = elementsFromSpec(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', '22:2509')!, 1080, 1080);
    const photo = social.find(e => e.role === 'photo-bleed')!;
    expect(photo.strokeWeight).toBeCloseTo(6.13, 1);   // its own 0.006, not the signature 0.0113
  });
});

describe('spec selection follows the target format', () => {
  it('returns the social board for a square frame', () => {
    expect(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', null, [1080, 1080])!.size).toEqual([1080, 1080]);
  });
  it('returns the hero board for a wide frame', () => {
    expect(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', null, [1440, 920])!.size).toEqual([1440, 920]);
  });
  it('returns the tall email board for a tall frame', () => {
    expect(findSpec(index, '6Bw7kac1iMSRaZLlNnPCeZ', null, [1080, 1350])!.size).toEqual([1200, 1395]);
  });
});
