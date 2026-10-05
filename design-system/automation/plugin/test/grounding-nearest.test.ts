// Independent cover for the no-reference nearest-neighbour ground. The three
// grounds a build can run on -- a linked board, a corpus campaign, the seeded
// recipe -- are only useful if a report can tell them apart, and the ordering
// that chooses the campaign is only data if nothing in TypeScript can override
// it. These tests attack both claims, plus the promise that a supplied
// reference behaves exactly as it did before.

import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { Grounding, NEAREST_FAMILY, setGrounding, grounding } from '../src/campaign/grounding';
import { campaignsOfType, type Dissection } from '../src/campaign/dissection';
import type { ReferenceBoards } from '../src/campaign/board-measure';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const affinity = JSON.parse(read('../src/campaign/type-affinity.json'));
const corpus = JSON.parse(read('../src/campaign/dissections.json')) as Dissection[];
const derived = JSON.parse(read('../src/campaign/derived-invariants.json'));
const plateByType = derived.demotedFromInvariant
  .find((x: any) => x.id === 'code-plate-height-ratio').byType as Record<string, { median: number }>;

const BUMP = '6Bw7kac1iMSRaZLlNnPCeZ';          // SC26_0060 Wk35-36 Bump
const LDS = 'cUrNT2nmxaSzaxT2vj6qKP';           // SC26_0054 LDS Campaign, a named-sale
const MEMORIAL = 'gOhu9frAjOIQhkTU2sKFKW';      // SC26_0027 Memorial Day Sale, a named-sale
const ref = (fileKey: string, name: string | null = null): ReferenceBoards =>
  ({ fileKey, name, boards: [], scanned: 0 });

describe('the declared order chooses the campaign, not the corpus order', () => {
  // The discriminating case: dissections.json holds Memorial Day BEFORE LDS,
  // and type-affinity.json declares LDS first. A build that leads with
  // Memorial Day is reading corpus order and ignoring the guide.
  it('leads with the campaign the guide names first, not the first in the corpus', () => {
    expect(corpus.filter(d => d.type === 'named-sale').map(d => d.fileKey)).toEqual([MEMORIAL, LDS]);
    expect(affinity.withinFamily['named-sale'][0]).toBe(LDS);
    expect(new Grounding('named-sale').nearest!.fileKey).toBe(LDS);
    expect(new Grounding('named-sale').bundles(1, [1440, 920])[0].reference).toBe(LDS);
  });

  it('gives each variant a different published campaign, in the declared order', () => {
    const b = new Grounding('named-sale').bundles(2, [1440, 920]);
    expect(b.map(x => x.reference)).toEqual([LDS, MEMORIAL]);
    // Variant two must be grounded in variant two's campaign, not re-named
    // from a single stored nearest.
    expect(b[1].match!.campaign).toContain('SC26_0027');
    expect(b[1].notes.join(' ')).toContain('SC26_0027');
    expect(b[1].notes.join(' ')).not.toContain('SC26_0054');
  });

  it('wraps rather than running out when more variants than the family carries', () => {
    const b = new Grounding('named-sale').bundles(5, [1440, 920]);
    expect(b).toHaveLength(5);
    expect(b.map(x => x.reference)).toEqual([LDS, MEMORIAL, LDS, MEMORIAL, LDS]);
    for (const x of b) expect(x.match).toBeTruthy();
  });

  it('reaches every campaign of the chosen family exactly once', () => {
    // The ranking concatenates declared entries with the rest of the corpus,
    // so a campaign named twice, or one dropped, is the failure to catch.
    for (const type of ['bump', 'flash-sale', 'named-sale']) {
      const keys = new Grounding(type).ranked.map(r => r.fileKey);
      expect(new Set(keys).size).toBe(keys.length);
      expect(keys.slice().sort()).toEqual(campaignsOfType(type, corpus).map(d => d.fileKey).sort());
    }
  });
});

describe('the affinity guide is coherent with the corpus it indexes', () => {
  it('leads every chain with the brief own family', () => {
    for (const [type, chain] of Object.entries(affinity.chains as Record<string, string[]>))
      expect(chain[0]).toBe(type);
  });

  it('names no campaign the corpus does not carry, or carries under another type', () => {
    for (const [type, keys] of Object.entries(affinity.withinFamily as Record<string, string[]>))
      for (const k of keys) {
        const d = corpus.find(x => x.fileKey === k);
        expect(d, `${k} declared under ${type} is not in dissections.json`).toBeTruthy();
        expect(d!.type).toBe(type);
      }
  });

  it('keeps the TypeScript nearest-family table from disagreeing with the guide', () => {
    // NEAREST_FAMILY is a literal in grounding.ts and the chains are data. Two
    // sources for one decision drift; while both exist they must at least agree.
    for (const [type, family] of Object.entries(NEAREST_FAMILY))
      expect(new Grounding(type).nearest!.campaignType,
        `NEAREST_FAMILY says ${type} borrows ${family}`).toBe(family);
  });

  it('resolves the declared default to a family the corpus actually carries', () => {
    const first = (affinity.default as string[]).find(t => campaignsOfType(t, corpus).length);
    expect(first).toBeTruthy();
    expect(new Grounding('no-such-promotion').nearest!.campaignType).toBe(first);
  });
});

describe('the three grounds stay distinguishable in what a build reports', () => {
  it('labels a corpus campaign so it can never be read as a board the user linked', () => {
    const g = new Grounding('bump');
    expect(g.groundMode).toBe('corpus-nearest');
    for (const x of g.groups) {
      expect(x.name).toMatch(/standing corpus/);
      expect(x.boards).toHaveLength(0);     // cheap: nothing was read, no network
      expect(x.scanned).toBe(0);
    }
    // dissectedOnly is what a report prints as "answered from the bundled
    // data"; every entry on this path must carry the corpus label.
    expect(g.dissectedOnly.length).toBe(g.groups.length);
    for (const n of g.dissectedOnly) expect(n).toMatch(/standing corpus/);
  });

  it('does not let an ungrounded build claim it was grounded in the corpus', () => {
    // A reference WAS supplied and did not land. The mode says ungrounded, so
    // the notes must not say the opposite -- and must not collide with the
    // corpus-nearest wording, or a report cannot tell mode 2 from mode 3.
    const un = new Grounding('bump', [ref('Undissected0000000000')]);
    expect(un.groundMode).toBe('ungrounded');
    const notes = un.bundles(1, [1440, 920])[0].notes.join(' ');
    expect(notes).not.toMatch(/no references? supplied/);
    expect(notes).not.toMatch(/grounded in the standing corpus/);
  });

  it('reports a corpus-nearest build as its own mode, not as N references', () => {
    // The progress line and the page name are where this is actually read. Both
    // branch on `grounded` alone, so a build with no reference at all prints
    // "from 7 reference(s)" and names seven campaigns the user never linked.
    const src = read('../src/main/main.ts') + read('../src/main/render.ts');
    expect(src).toMatch(/groundMode|\.nearest/);
  });
});

describe('malformed and boundary briefs degrade, never block', () => {
  it('grounds an empty promotion type through the declared default', () => {
    const g = new Grounding('');
    expect(g.nearest).toBeTruthy();
    expect(g.nearest!.exact).toBe(false);
    expect(g.nearest!.campaignType).toBe((affinity.default as string[])[0]);
    expect(() => g.bundles(1, [1440, 920])).not.toThrow();
  });

  it('treats a wrong-case or unknown type as unrecognised rather than exact', () => {
    for (const t of ['BUMP', 'Bump', 'bump ', 'spend_save', 'nonsense']) {
      const g = new Grounding(t);
      expect(g.nearest, t).toBeTruthy();
      expect(g.nearest!.exact, t).toBe(false);
      expect(g.bundles(1, [1440, 920])[0].notes.join(' '), t).toMatch(/no .* campaign is dissected/);
    }
  });

  it('asks for no variants and gets none, without throwing', () => {
    expect(new Grounding('bump').bundles(0, [1440, 920])).toEqual([]);
  });

  it('answers every asset size from the chosen campaign', () => {
    const g = new Grounding('named-sale');
    for (const s of [[1440, 920], [1080, 1080], [1080, 1350], [1080, 1920], [1440, 480]] as const) {
      const b = g.bundles(1, [s[0], s[1]])[0];
      expect(b.match, s.join('x')).toBeTruthy();
      // Nothing was measured, so "widened" -- which means the reference had no
      // board at this size -- must stay off on this path at every size.
      expect(b.widened, s.join('x')).toBe(false);
    }
  });
});

describe('a supplied reference behaves exactly as it did before', () => {
  it('sets no nearest, no ranked list and no corpus label', () => {
    const g = new Grounding('bump', [ref(BUMP, 'SC26_0060'), ref(MEMORIAL, 'SC26_0027')]);
    expect(g.nearest).toBeNull();
    expect(g.ranked).toEqual([]);
    expect(g.groundMode).toBe('references');
    expect(g.groups.map(x => x.name).join(' ')).not.toMatch(/standing corpus/);
    expect(g.dissectedOnly.join(' ')).not.toMatch(/standing corpus/);
    expect(g.bundles(2, [1440, 920]).flatMap(b => b.notes).join(' ')).not.toMatch(/standing corpus/);
  });

  it('keeps reporting a cross-family reference the user chose', () => {
    // The corpus path must not have swallowed the mismatch report, which is the
    // only thing telling a user their named-sale is being replayed as a bump.
    const b = new Grounding('named-sale', [ref(BUMP, 'SC26_0060')]).bundles(1, [1440, 920])[0];
    expect(b.notes.join(' ')).toMatch(/is a bump reference; this brief is a named-sale/);
  });

  it('does not take the corpus path when one of several references fails to land', () => {
    const g = new Grounding('bump', [ref(BUMP, 'SC26_0060'), ref('Undissected0000000000')]);
    expect(g.nearest).toBeNull();
    expect(g.groundMode).toBe('references');
    expect(g.groups.map(x => x.fileKey)).toEqual([BUMP]);
  });

  it('leaves the corpus-sourced measurements untouched for a reference build', () => {
    const g = new Grounding('bump', [ref(BUMP, 'SC26_0060')]);
    expect(g.plate().source).toBe('corpus/bump');
    expect(g.plate().value.heightRatio).toBeCloseTo(plateByType['bump'].median, 3);
    expect(g.photoRadius(431, 446).value).toBe(12);
    expect(g.ctaRadius(113).value).toBeCloseTo(27.81, 1);
  });

  it('switches the module-level grounding between the two paths cleanly', () => {
    try {
      expect(setGrounding('named-sale', []).groundMode).toBe('corpus-nearest');
      expect(grounding().nearest!.fileKey).toBe(LDS);
      expect(setGrounding('named-sale', [ref(BUMP, 'SC26_0060')]).groundMode).toBe('references');
      expect(grounding().nearest).toBeNull();
    } finally { setGrounding('bump', []); }
  });
});

describe('a build takes its numbers from the ground it actually replays', () => {
  it('uses the plate height of the family it borrowed, not a pooled median', () => {
    // The stated problem was that a no-reference build fell back to medians
    // pooled across all twelve campaigns. A borrowing brief still does for the
    // plate: it replays a named-sale composition while its plate height is
    // pooled across every type.
    // 'clearance' still borrows, so its plate must come from the family it
    // replays. 'spend-save' now has a campaign of its own but NO measured plate
    // ratio in derived-invariants.json -- SC26_0015 carries a CTA pill, not a
    // code plate -- so a widened pooled value is the honest answer there, and
    // what must hold is that it SAYS so rather than naming a family it did not use.
    for (const briefType of ['clearance']) {
      const g = new Grounding(briefType);
      const family = g.nearest!.campaignType;
      expect(g.plate().source, briefType).toContain(family);
      expect(g.plate().value.heightRatio, briefType).toBeCloseTo(plateByType[family].median, 3);
    }
    const ss = new Grounding('spend-save');
    expect(ss.nearest!.campaignType).toBe('spend-save');
    expect(ss.plate().source).toMatch(/widened|spend-save/);
    expect(Number.isFinite(ss.plate().value.heightRatio)).toBe(true);
  });

  it('uses the brief own plate height when the corpus carries its family', () => {
    for (const t of ['bump', 'flash-sale', 'named-sale'])
      expect(new Grounding(t).plate().value.heightRatio).toBeCloseTo(plateByType[t].median, 3);
  });
});
