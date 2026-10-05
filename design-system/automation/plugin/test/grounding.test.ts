import { it, expect, describe } from 'vitest';
import { archetypeOf } from '../src/campaign/variables';
import { Grounding, setGrounding, grounding } from '../src/campaign/grounding';
import type { BoardMeasure, ReferenceBoards } from '../src/campaign/board-measure';

const board = (o: Partial<BoardMeasure>): BoardMeasure => ({
  n: 'b', s: [1440, 920], cb: true, ov: 0, a: 'collage', capH: 0.072, bw: 0.49, mg: 0.038,
  cs: 'L', lk: [], lv: 'B-stacked-prefix', gr: 0, pc: 1, ic: 5, rad: 13,
  cr: [[0.8, 0.77, 0.5, 0.5]], ac: '#f14222', aa: 0.006, pl: [[1.184, 2, 7.13]], tc: 4, ...o,
});
const group = (fileKey: string, name: string, boards: BoardMeasure[]): ReferenceBoards =>
  ({ fileKey, name, boards, scanned: boards.length });

const S58 = group('EB6', 'SC26_0058', [
  board({ a: 'full-bleed-subject-opposite', capH: 0.163, rad: 0, cr: [[0.8, 0.767, 0.5, 0.559]], ac: '#f14222', gr: 1 }),
  board({ a: 'flat-field-grain-type', capH: 0.163, rad: 7, cr: [], gr: 1 }),
]);
const S60 = group('6Bw', 'SC26_0060', [
  board({ a: 'collage', capH: 0.072, rad: 13, cr: [] }),
  board({ a: 'band', capH: 0.071, rad: 6, cr: [[0.844, 0.786, 0.561, 0.607]] }),
]);

describe('with no reference, it still answers from the standing corpus', () => {
  const g = new Grounding('bump');
  it('reports that it was grounded on a corpus campaign, not on a linked board', () => {
    expect(g.groundMode).toBe('corpus-nearest');
    expect(g.nearest!.campaignType).toBe('bump');
  });
  it('gives a photo radius proportional to the tile short side', () => {
    expect(g.photoRadius(431, 446).value).toBe(12);        // 431 * 0.0269
    expect(g.photoRadius(431, 446).source).toContain('corpus');
  });
  it('gives a CTA radius of a quarter of the button height', () => {
    expect(g.ctaRadius(113).value).toBeCloseTo(27.81, 1);
  });
  it('uses the bump plate height, not a pooled average', () => {
    expect(g.plate().value.heightRatio).toBeCloseTo(2.029, 3);
    expect(g.plate().value.widthRatio).toBe(1.19);
  });
  it('offers the three plate clusters and picks none by default', () => {
    expect(g.plate().value.radiusK).toBeNull();
    expect(g.plate().value.clusters.sort()).toEqual(['crisp', 'soft', 'square']);
    expect(g.plate('square').value.radiusK).toBe(0);
  });
  it('takes the plate height of the family it borrows, for an unmeasured type', () => {
    // This used to assert a 'widened' source -- a height pooled across all
    // twelve campaigns. An unmeasured type now borrows the family it actually
    // replays, so the plate comes from that family instead of from a median no
    // published campaign uses. The borrow is still named in the source.
    const g = new Grounding('clearance');
    expect(g.nearest).toBeTruthy();
    expect(g.plate().source).toContain(g.nearest!.campaignType);
    // A type the corpus HAS measured is unaffected.
    expect(new Grounding('bump', [], 'offer').plate().source).toContain('bump');
  });
});

describe('grounded in reference boards', () => {
  const g = new Grounding('bump', [S58, S60]);
  it('counts the boards it is grounded in', () => {
    expect(g.grounded).toBe(true);
    expect(g.boardCount).toBe(4);
  });
  it('takes the photo radius from the references, not the corpus', () => {
    const r = g.photoRadius(431, 446);
    expect(r.grounded).toBe(true);
    expect(r.source).toBe('references');
    expect(r.value).toBe(7);                                // median of 7, 13, 6
  });
  it('converts a measured crop window into a zoom for this frame', () => {
    const z = g.cropZoom(1440, 920, { width: 4096, height: 2731 });
    expect(z.grounded).toBe(true);
    expect(z.value).toBeGreaterThan(1);
  });
  it('never pools cap height across campaigns, because they differ 2.3x', () => {
    expect(g.capHeight([1440, 920], 'EB6').value).toBeCloseTo(0.163, 3);
    expect(g.capHeight([1440, 920], '6Bw').value).toBeCloseTo(0.071, 3);
  });
});

describe('variant bundles', () => {
  const g = new Grounding('bump', [S58, S60]);
  const b = g.bundles(3, [1440, 920]);
  it('draws each variant from a single campaign', () => {
    expect(b[0].reference).toBe('EB6');
    expect(b[1].reference).toBe('6Bw');
    expect(b[2].reference).toBe('EB6');
  });
  it('keeps each campaign own type scale rather than mixing them', () => {
    expect(b[0].capHeight).toBeCloseTo(0.163, 3);
    expect(b[1].capHeight).toBeCloseTo(0.071, 3);
    expect(b[2].capHeight).toBeCloseTo(0.163, 3);
  });
  it('gives every variant a different layout', () => {
    expect(new Set(b.map(x => x.archetype)).size).toBe(3);
  });
  it('gives every variant a different plate treatment', () => {
    expect(new Set(b.map(x => x.plateCluster)).size).toBe(3);
  });
  it('still produces three with no references at all, and says so', () => {
    const u = new Grounding('bump').bundles(3, [1440, 920]);
    expect(u).toHaveLength(3);
    expect(u[0].notes.join(' ')).toContain('standing corpus');
    // This used to require three DISTINCT archetypes, which was guaranteed by a
    // seeded cycle alt[i % alt.length]. That cycle is what built a collage and a
    // band from SC26_0021, a reference that is one full-bleed photograph, so the
    // reference "did not come through". The archetype is now derived from each
    // ground's own measured variables, and variety is a CONSEQUENCE of grounding
    // on different campaigns rather than something the renderer manufactures.
    for (const b of u) expect(b.archetype).toBeTruthy();
    // Each variant's archetype must match what its own reference variables say.
    for (const b of u) if (b.rv) expect(b.archetype).toBe(archetypeOf(b.rv));
  });
  it('notes when a reference has nothing at the requested size', () => {
    const only1x1 = group('X', 'Social only', [board({ s: [1080, 1080], capH: 0.249 })]);
    expect(new Grounding('bump', [only1x1]).bundles(1, [1440, 920])[0].notes.join(' '))
      .toContain('no board at 1440x920');
  });
});

// A reference of another promotion type replays that campaign's composition
// verbatim, so the brief's own type has to take part in choosing one.
describe('the brief promotion type takes part in choosing a reference', () => {
  const BUMP = '6Bw7kac1iMSRaZLlNnPCeZ';        // SC26_0060 Wk35-36 Bump
  const NAMED = 'gOhu9frAjOIQhkTU2sKFKW';       // SC26_0027 Memorial Day Sale
  const ref = (fileKey: string, name: string): ReferenceBoards =>
    ({ fileKey, name, boards: [], scanned: 0 });

  it('prefers the named-sale reference when a named-sale brief supplies both', () => {
    const g = new Grounding('named-sale', [ref(BUMP, 'SC26_0060'), ref(NAMED, 'SC26_0027')]);
    expect(g.groups[0].fileKey).toBe(NAMED);
    const b = g.bundles(1, [1440, 920])[0];
    expect(b.reference).toBe(NAMED);
    expect(b.match!.campaignType).toBe('named-sale');
    expect(b.notes.join(' ')).not.toMatch(/reference; this brief/);
  });
  it('still uses a lone bump reference on a named-sale brief, naming both types', () => {
    const g = new Grounding('named-sale', [ref(BUMP, 'SC26_0060')]);
    expect(g.groups[0].fileKey).toBe(BUMP);
    const b = g.bundles(1, [1440, 920])[0];
    expect(b.reference).toBe(BUMP);
    expect(b.match!.asset.type).toBe('hero-desktop');
    expect(b.notes.join(' ')).toMatch(/is a bump reference; this brief is a named-sale/);
  });
  it('leaves a bump brief ordering untouched', () => {
    const g = new Grounding('bump', [ref(BUMP, 'SC26_0060'), ref(NAMED, 'SC26_0027')]);
    expect(g.groups.map(x => x.fileKey)).toEqual([BUMP, NAMED]);
    const b = g.bundles(2, [1440, 920]);
    expect(b[0].reference).toBe(BUMP);
    expect(b[0].notes.join(' ')).not.toMatch(/reference; this brief/);
    expect(b[1].notes.join(' ')).toMatch(/is a named-sale reference; this brief is a bump/);
  });
  it('flags a bump reference on a spend-save brief, now that the types differ', () => {
    // This asserted the note must NOT fire, from when spend-save was DEFINED to
    // borrow the bump family and so a bump reference was a family match. A
    // spend-save campaign is now dissected, so a bump reference is a genuine
    // type mismatch and saying so is correct -- it still grounds the build.
    const b = new Grounding('spend-save', [ref(BUMP, 'SC26_0060')]).bundles(1, [1440, 920])[0];
    expect(b.notes.join(' ')).toMatch(/this brief is a spend-save/);
    expect(b.match).toBeTruthy();
  });
  it('reports a mismatch without refusing to ground the build', () => {
    const g = new Grounding('named-sale', [ref(BUMP, 'SC26_0060')]);
    expect(g.grounded).toBe(true);
    expect(g.bundles(1, [1440, 920])[0].match).toBeTruthy();
  });
});

describe('the renderer reads one grounding per build', () => {
  it('falls back to the corpus when a build supplies no references', () => {
    expect(setGrounding('bump', []).groundMode).toBe('corpus-nearest');
    expect(grounding().photoRadius(431, 446).source).toContain('corpus');
  });
  it('switches to references once a build supplies them', () => {
    setGrounding('bump', [S58, S60]);
    expect(grounding().photoRadius(431, 446).source).toBe('references');
    setGrounding('bump', []);   // leave the module clean for other suites
  });
});

// "Why not match the brief to a nearest neighbour?" — with nothing linked, the
// build is grounded on the closest published campaign rather than on medians
// pooled across all twelve, which is a composition nobody shipped.
describe('with no reference at all, the nearest corpus campaign grounds the build', () => {
  it('grounds a named-sale brief on a named-sale campaign', () => {
    const g = new Grounding('named-sale');
    expect(g.nearest!.campaignType).toBe('named-sale');
    expect(g.nearest!.exact).toBe(true);
    expect(g.grounded).toBe(true);
    const b = g.bundles(1, [1440, 920])[0];
    expect(b.match!.campaignType).toBe('named-sale');
    expect(b.match!.asset.type).toBe('hero-desktop');
  });
  it('names the campaign it chose, distinguishably from a linked reference', () => {
    const g = new Grounding('named-sale');
    expect(g.groups[0].name).toContain('standing corpus');
    expect(g.groups[0].name).toContain(g.nearest!.campaign);
    const notes = g.bundles(1, [1440, 920])[0].notes.join(' ');
    expect(notes).toContain('standing corpus');
    expect(notes).toContain(g.nearest!.campaign);
  });
  it('grounds a spend-save brief on its own family, now that one is dissected', () => {
    // This asserted a BORROW from a bump, from when the corpus carried no
    // spend-and-save. SC26_0015 is now dissected, and its offer is a dollar
    // amount rather than a percentage, so the borrow is no longer correct.
    const g = new Grounding('spend-save');
    expect(g.nearest).toBeTruthy();
    expect(g.nearest!.exact).toBe(true);
    expect(g.nearest!.campaignType).toBe('spend-save');
    expect(g.bundles(1, [1440, 920])[0].match).toBeTruthy();
  });
  it('reports a borrow only for a type the corpus carries no campaign of', () => {
    // The borrow machinery still has to work; it just no longer fires for
    // spend-save. A type nothing is dissected for exercises the same path.
    const g = new Grounding('clearance');
    expect(g.nearest!.exact).toBe(false);
    const notes = g.bundles(1, [1440, 920])[0].notes.join(' ');
    expect(notes).toMatch(/no clearance campaign is dissected/);
    expect(notes).toMatch(/named-sale|flash-sale|bump/);
  });
  it('reads the affinity order from data, not from the renderer', () => {
    // A promotion type absent from the chains falls through the declared
    // default rather than failing to ground.
    const g = new Grounding('something-nobody-declared');
    expect(g.nearest!.campaignType).toBe('bump');
    expect(g.nearest!.exact).toBe(false);
  });
  it('changes nothing when the user did supply a reference', () => {
    const g = new Grounding('bump', [S58, S60]);
    expect(g.nearest).toBeNull();
    expect(g.groundMode).toBe('references');
    expect(g.groups.map(x => x.fileKey)).toEqual(['EB6', '6Bw']);
    expect(g.bundles(2, [1440, 920]).map(b => b.notes.join(' ')).join(' ')).not.toContain('standing corpus');
  });
  it('does not substitute a campaign for a reference that was supplied and did not land', () => {
    // A link that resolved to nothing is a thing to report, not a licence to
    // replay a campaign the user never asked for.
    const g = new Grounding('bump', [{ fileKey: 'Undissected0000000000', name: null, boards: [], scanned: 0 }]);
    expect(g.nearest).toBeNull();
    expect(g.groundMode).toBe('ungrounded');
  });
});
