import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { findAsset, type Dissection } from '../src/campaign/dissection';
import { Grounding, NEAREST_FAMILY } from '../src/campaign/grounding';
import type { BoardMeasure, ReferenceBoards } from '../src/campaign/board-measure';

// Independent adversarial cover for "prefer a reference of the brief's own
// promotion type". These probe the ways the ranking can be subtly wrong rather
// than the happy path: order stability, exhaustiveness of the partition, the
// family substitution, and the guarantee that nothing is ever refused.

const all = JSON.parse(readFileSync(new URL('../src/campaign/dissections.json', import.meta.url), 'utf8')) as Dissection[];
const BUMP_60 = '6Bw7kac1iMSRaZLlNnPCeZ';      // SC26_0060 Wk35-36 Bump
const BUMP_58 = 'EB6Jt7yWrWT3mY3NfxpDe0';      // SC26_0058 Wk33 Bump
const BUMP_51 = '6n6Jyw7cQcN5nh49i1GDDK';      // SC26_0051 Bump August
const NAMED_27 = 'gOhu9frAjOIQhkTU2sKFKW';     // SC26_0027 Memorial Day Sale
const NAMED_54 = 'cUrNT2nmxaSzaxT2vj6qKP';     // SC26_0054 LDS Campaign
const FLASH_21 = 'QKGwnY2Wywxvv5viQZcN7n';     // SC26_0021 Flash Sale Apr 4
const ref = (fileKey: string, name: string | null = null): ReferenceBoards =>
  ({ fileKey, name, boards: [], scanned: 0 });
const board = (o: Partial<BoardMeasure> = {}): BoardMeasure => ({
  n: 'b', s: [1440, 920], cb: true, ov: 0, a: 'collage', capH: 0.072, bw: 0.49, mg: 0.038,
  cs: 'L', lk: [], lv: 'B-stacked-prefix', gr: 0, pc: 1, ic: 5, rad: 13,
  cr: [[0.8, 0.77, 0.5, 0.5]], ac: '#f14222', aa: 0.006, pl: [[1.184, 2, 7.13]], tc: 4, ...o,
});
const keys = (g: Grounding) => g.groups.map(x => x.fileKey);

describe('the type partition is exhaustive and order-stable', () => {
  it('keeps every usable reference, dropping none while ranking', () => {
    // A predicate written with the wrong boolean joiner silently loses groups.
    const g = new Grounding('named-sale',
      [ref(BUMP_60), ref(NAMED_27), ref(FLASH_21), ref(NAMED_54), ref(BUMP_58)]);
    expect(g.groups).toHaveLength(5);
    expect(keys(g).slice().sort()).toEqual([BUMP_58, BUMP_60, FLASH_21, NAMED_27, NAMED_54].sort());
  });
  it('preserves the user order WITHIN the preferred block', () => {
    const g = new Grounding('named-sale', [ref(NAMED_54), ref(BUMP_60), ref(NAMED_27)]);
    expect(keys(g).slice(0, 2)).toEqual([NAMED_54, NAMED_27]);
  });
  it('preserves the user order WITHIN the demoted block', () => {
    // Three mismatches of two different families must come out in the order
    // given, not grouped by family or reversed.
    const g = new Grounding('named-sale', [ref(BUMP_60), ref(FLASH_21), ref(BUMP_58)]);
    expect(keys(g)).toEqual([BUMP_60, FLASH_21, BUMP_58]);
  });
  it('promotes a matching reference from last place to first', () => {
    const g = new Grounding('named-sale', [ref(BUMP_60), ref(BUMP_58), ref(FLASH_21), ref(NAMED_27)]);
    expect(keys(g)[0]).toBe(NAMED_27);
  });
  it('ranks by type even when the mismatched reference was actually read', () => {
    // Boards present must not buy a reference precedence over its type; the
    // ranking is about composition family, not how much was measured.
    const g = new Grounding('named-sale',
      [{ fileKey: BUMP_60, name: 'SC26_0060', boards: [board(), board()], scanned: 2 }, ref(NAMED_27)]);
    expect(keys(g)[0]).toBe(NAMED_27);
    expect(g.boardCount).toBe(2);
  });
});

describe('an explicit single choice is never reordered or refused', () => {
  for (const [brief, key, label] of [
    ['named-sale', BUMP_60, 'a bump on a named sale'],
    ['bump', NAMED_27, 'a named sale on a bump'],
    ['flash-sale', BUMP_58, 'a bump on a flash sale'],
  ] as const) {
    it('uses ' + label + ' as given, and grounds the build', () => {
      const g = new Grounding(brief, [ref(key)]);
      expect(keys(g)).toEqual([key]);
      expect(g.grounded).toBe(true);
      const b = g.bundles(1, [1440, 920])[0];
      expect(b.reference).toBe(key);
      expect(b.match).toBeTruthy();
    });
  }
  it('does not reorder when a second reference was unusable', () => {
    // Two supplied, one neither read nor dissected: what survives is a single
    // explicit choice and must stay one.
    const g = new Grounding('named-sale', [ref(BUMP_60), ref('Undissected0000000000')]);
    expect(keys(g)).toEqual([BUMP_60]);
  });
});

describe('the mismatch note names both types and does not count as a widening', () => {
  const b = new Grounding('named-sale', [ref(BUMP_60)]).bundles(1, [1440, 920])[0];
  it('names the reference type and the brief type', () => {
    const n = b.notes.join(' ');
    expect(n).toContain('bump');
    expect(n).toContain('named-sale');
    expect(n).toContain('SC26_0060');
  });
  it('says the build continued rather than stopping', () => {
    expect(b.notes.join(' ')).toMatch(/reduced precision|Replayed as given/i);
  });
  it('does not mark the bundle widened, which means a missing format', () => {
    // widened is read as "no board at this size"; a type mismatch is a
    // different loss and must not be reported as that one. Read off a
    // reference that DOES carry the format, so the only note is the mismatch.
    const read = new Grounding('named-sale',
      [{ fileKey: BUMP_60, name: 'SC26_0060', boards: [board()], scanned: 1 }]).bundles(1, [1440, 920])[0];
    expect(read.notes.join(' ')).toMatch(/this brief is a named-sale/);
    expect(read.widened).toBe(false);
  });
  it('carries no mismatch note when the types agree', () => {
    const ok = new Grounding('named-sale', [ref(NAMED_27)]).bundles(1, [1440, 920])[0];
    expect(ok.notes.join(' ')).not.toMatch(/this brief is a/);
    expect(ok.match!.campaignType).toBe('named-sale');
  });
  it('notes the mismatch on every demoted variant, not just the first', () => {
    const bs = new Grounding('named-sale', [ref(NAMED_27), ref(BUMP_60)]).bundles(2, [1440, 920]);
    expect(bs[0].notes.join(' ')).not.toMatch(/this brief is a/);
    expect(bs[1].notes.join(' ')).toMatch(/this brief is a named-sale/);
  });
});

describe('the nearest-family substitution drives ranking, not the raw type', () => {
  it('declares no borrow for spend-save, which now has its own campaign', () => {
    expect(NEAREST_FAMILY['spend-save']).toBeUndefined();
  });
  it('leaves the user order untouched when no reference matches the family', () => {
    // This asserted a bump was promoted ahead of a flash sale for a spend-save
    // brief, via the NEAREST_FAMILY substitution. With spend-save its own family,
    // NEITHER of these two references matches it -- and the documented rule is
    // that an unmatched set keeps the order the user gave, with the mismatch
    // reported rather than silently reordered.
    const g = new Grounding('spend-save', [ref(FLASH_21), ref(BUMP_60)]);
    expect(keys(g)[0]).toBe(FLASH_21);
    expect(g.bundles(1, [1440, 920])[0].notes.join(' ')).toMatch(/this brief is a spend-save/);
  });
  it('still reports it, so a spend-save build on a bump is not sold as exact', () => {
    // The wording changed with the meaning. This used to be a "nearest family"
    // borrow note; a bump reference on a spend-save brief is now a plain type
    // MISMATCH, which is the stronger statement. What must not change is that
    // the build says something rather than passing the reference off as a match.
    const b = new Grounding('spend-save', [ref(BUMP_60)]).bundles(1, [1440, 920])[0];
    expect(b.notes.join(' ')).toMatch(/is a bump reference; this brief is a spend-save/);
    expect(b.notes.join(' ')).toMatch(/reduced precision/);
  });
  it('flags a flash-sale reference on a spend-save brief against the family', () => {
    const b = new Grounding('spend-save', [ref(FLASH_21)]).bundles(1, [1440, 920])[0];
    expect(b.notes.join(' ')).toMatch(/flash-sale reference/);
  });
});

describe('a bump brief behaves exactly as before', () => {
  it('leaves three real bump references in the order supplied', () => {
    const g = new Grounding('bump', [ref(BUMP_51), ref(BUMP_60), ref(BUMP_58)]);
    expect(keys(g)).toEqual([BUMP_51, BUMP_60, BUMP_58]);
    for (const b of g.bundles(3, [1440, 920]))
      expect(b.notes.join(' ')).not.toMatch(/this brief is a/);
  });
  it('still draws each variant from a single campaign, cycling in order', () => {
    const b = new Grounding('bump', [ref(BUMP_60), ref(BUMP_58)]).bundles(3, [1440, 920]);
    expect(b.map(x => x.reference)).toEqual([BUMP_60, BUMP_58, BUMP_60]);
  });
  it('grounds a no-reference bump on the corpus and says which campaign', () => {
    // This assertion used to require match === null, from when a no-reference
    // build fell back to pooled medians. Grounding on the nearest corpus
    // campaign is the behaviour that replaced it, so the contract to hold is
    // that the mode is distinguishable and the campaign is named -- not that
    // nothing was matched.
    const g = new Grounding('bump');
    const u = g.bundles(3, [1440, 920]);
    expect(u).toHaveLength(3);
    expect(g.groundMode).toBe('corpus-nearest');
    expect(g.nearest!.campaignType).toBe('bump');
    expect(u[0].notes.join(' ')).toContain('standing corpus');
  });
});

describe('an unknown family is ranked as unknown, not as wrong', () => {
  const local = (): ReferenceBoards => ({ fileKey: 'local', name: 'Measured here', boards: [board()], scanned: 1 });
  it('does not demote a locally measured page below a known mismatch', () => {
    // "local" is the only reference that works without a Figma token; treating
    // its absent dissection as a wrong family would bury the user's own page.
    // The mismatch is supplied FIRST, so an unknown family that was wrongly
    // demoted alongside it would leave this order untouched and be caught.
    const g = new Grounding('named-sale', [ref(BUMP_60), local()]);
    expect(keys(g)).toEqual(['local', BUMP_60]);
  });
  it('ranks an unknown family ahead of every known mismatch', () => {
    const g = new Grounding('named-sale', [ref(BUMP_60), ref(FLASH_21), local()]);
    expect(keys(g)[0]).toBe('local');
  });
  it('keeps a matching reference and a local page both in the preferred block', () => {
    const g = new Grounding('named-sale', [ref(NAMED_27), local()]);
    expect(keys(g)).toEqual([NAMED_27, 'local']);
  });
  it('emits no mismatch note for a reference with no dissection at all', () => {
    const b = new Grounding('named-sale', [local()]).bundles(1, [1440, 920])[0];
    expect(b.match).toBeNull();
    expect(b.notes.join(' ')).not.toMatch(/this brief is a/);
  });
});

describe('the match carries its campaign type on every selection path', () => {
  it('on an exact asset-type match', () => {
    const m = findAsset(NAMED_54, 1440, 920, all)!;
    expect(m.matchedBy).toBe('type');
    expect(m.campaignType).toBe('named-sale');
  });
  it('on a related-type fallback', () => {
    const m = findAsset(NAMED_27, 375, 680, all)!;
    expect(m.matchedBy).toBe('related');
    expect(m.campaignType).toBe('named-sale');
  });
  it('on the last-resort nearest-shape fallback', () => {
    const m = findAsset(FLASH_21, 900, 900, all)!;
    expect(m.matchedBy).toBe('aspect');
    expect(m.campaignType).toBe('flash-sale');
  });
  it('agrees with the dissection entry for all twelve campaigns', () => {
    // The type must be read off the campaign, never off the asset, or a hero
    // and a social tile of one campaign could disagree.
    for (const d of all) {
      const m = findAsset(d.fileKey, 1440, 920, all);
      expect(m && m.campaignType).toBe(d.type);
      const s = findAsset(d.fileKey, 1080, 1920, all);
      expect(s && s.campaignType).toBe(d.type);
    }
  });
  it('resolves against the bundled dissections with no corpus passed in', () => {
    // Grounding calls findAsset with the default argument; a broken default
    // binding would make every reference unknown-family and the ranking inert.
    expect(findAsset(BUMP_60, 1440, 920)!.campaignType).toBe('bump');
    expect(findAsset(NAMED_27, 1440, 920)!.campaignType).toBe('named-sale');
  });
});

describe('malformed and degenerate input degrades, never throws', () => {
  it('survives a frame of zero size', () => {
    const m = findAsset(BUMP_60, 0, 0, all);
    expect(m && m.campaignType).toBe('bump');
  });
  it('survives a non-finite frame size', () => {
    expect(() => findAsset(BUMP_60, NaN, NaN, all)).not.toThrow();
  });
  it('returns null for a dissection carrying no assets, rather than throwing', () => {
    const empty = [{ campaign: 'Empty', fileKey: 'EmptyKey', type: 'named-sale', direction: {}, assets: [] }] as unknown as Dissection[];
    expect(findAsset('EmptyKey', 1440, 920, empty)).toBeNull();
  });
  it('grounds an empty reference list without a mismatch note', () => {
    // An empty list is now the corpus-nearest path rather than the ungrounded
    // one, so `grounded` is true. What must still hold is that nothing is
    // reported as a type MISMATCH: the user linked nothing to mismatch against.
    const g = new Grounding('named-sale', []);
    expect(g.groundMode).toBe('corpus-nearest');
    expect(g.nearest!.campaignType).toBe('named-sale');
    expect(g.bundles(1, [1440, 920])[0].notes.join(' ')).not.toMatch(/this brief is a/);
  });
  it('accepts a promotion type with no dissected references of its own', () => {
    const g = new Grounding('clearance', [ref(BUMP_60), ref(NAMED_27)]);
    expect(g.groups).toHaveLength(2);
    expect(g.bundles(2, [1440, 920]).every(b => b.notes.join(' ').includes('clearance'))).toBe(true);
  });
  it('accepts an empty promotion type string without reordering', () => {
    const g = new Grounding('', [ref(BUMP_60), ref(NAMED_27)]);
    expect(keys(g)).toEqual([BUMP_60, NAMED_27]);
  });
});
