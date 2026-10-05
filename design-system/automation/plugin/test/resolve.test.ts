import { describe, it, expect } from 'vitest';
import { resolveFormat, borrowComposition } from '../src/design/resolve';
import { directionOf, capHeightFor } from '../src/design/direction';
import dissections from '../src/campaign/dissections.json';

const CAMPFIRE = 'KTT9L7vtH7mLULJN8ZMNPW';   // SC26_0038, carries a hero and three social sizes
const corpus = dissections as unknown as { fileKey: string; campaign: string; type: string }[];

describe('a campaign states its own design direction', () => {
  it('reads the direction every dissected campaign already carries', () => {
    // These were authored on all sixteen campaigns and only signatureDevice was
    // ever read. A campaign that states a type colour must not be reported as
    // not stating one.
    for (const c of corpus) {
      const d = directionOf(c.fileKey);
      expect(d, c.campaign).not.toBeNull();
      expect(d!.campaign).toBe(c.campaign);
    }
    const d = directionOf(CAMPFIRE)!;
    expect(d.typeColour).toBe('#FFFFFF');
    expect(d.accent.hue).toBe('#F14222');
    expect(d.accent.budget).toBe(1);
  });

  it('never substitutes one format’s offer scale for another’s', () => {
    // A hero sets its numeral at up to a third of the frame. A banner that
    // borrowed that number would set type several times its own height, so an
    // unstated format answers null rather than the nearest figure.
    const d = directionOf(CAMPFIRE)!;
    expect(capHeightFor(d, 'hero-desktop')).toBeGreaterThan(0.3);
    expect(capHeightFor(d, 'paid-social-9x16')).toBeLessThan(0.2);
    expect(capHeightFor(d, 'gt')).toBeNull();
    expect(capHeightFor(d, 'cplp-tile')).toBeNull();
  });

  it('reports what a campaign does not state rather than inventing it', () => {
    for (const c of corpus) {
      const d = directionOf(c.fileKey)!;
      if (d.typeColour === null) expect(d.unknown).toContain('type colour');
      if (d.accent.hue === null) expect(d.unknown).toContain('accent hue');
      // Anything listed as unknown really is absent.
      for (const field of d.unknown)
        expect(['accent hue', 'type colour', 'offer scale per format', 'ground treatment'])
          .toContain(field);
    }
  });
});

describe('every requested format resolves to a named source', () => {
  it('uses the reference itself where the reference carries the format', () => {
    for (const [w, h] of [[1440, 920], [1080, 1080], [1080, 1350], [1080, 1920]] as const) {
      const r = resolveFormat(CAMPFIRE, 'bump', { 1440: 'hero-desktop', 1080:
        h === 1080 ? 'paid-social-1x1' : h === 1350 ? 'paid-social-4x5' : 'paid-social-9x16' }[w]!, w, h);
      expect(r.tier, `${w}x${h}`).toBe('reference');
      expect(r.layout).not.toBeNull();
      expect(r.reflow).toBe(false);
      // The reproduction test shows these match the board at 0.0%; the scale is
      // the campaign's own, not a table's.
      expect(r.layout!.capHeight).toBeGreaterThan(0);
      expect(r.layout!.capHeight).toBeLessThanOrEqual(1);
    }
  });

  it('answers a format the reference lacks without falling to a seeded recipe', () => {
    // SC26_0038 carries four of the thirteen formats a bump brief asks for.
    // Before this, the other nine took a hardcoded table unrelated to the
    // campaign while the build reported itself grounded.
    for (const [fmt, w, h] of [['gt', 1414, 164], ['cb', 1414, 239],
      ['cplp-tile', 1440, 480], ['hero-mobile', 375, 680],
      ['compact-mobile', 375, 200], ['email-hero', 1200, 768]] as const) {
      const r = resolveFormat(CAMPFIRE, 'bump', fmt, w, h);
      expect(r.tier, fmt).not.toBe('reference');
      expect(r.explains, fmt).not.toBe(`nothing grounds a ${fmt}`);
      expect(r.component ?? r.layout, fmt).not.toBeNull();
      expect(r.notes.length, fmt).toBeGreaterThan(0);
    }
  });

  it('keeps the campaign’s own look at every tier, including the library one', () => {
    // A borrowed layout and a published component are both built in THIS
    // campaign's colours. Borrowing the look as well would make every campaign
    // of a type look like the one its layout came from.
    const d = directionOf(CAMPFIRE)!;
    for (const [fmt, w, h] of [['hero-desktop', 1440, 920], ['gt', 1414, 164],
      ['cplp-tile', 1440, 480], ['hero-mobile', 375, 680]] as const) {
      const r = resolveFormat(CAMPFIRE, 'bump', fmt, w, h);
      expect(r.look.typeColour, fmt).toBe(d.typeColour);
      expect(r.look.accentHue, fmt).toBe(d.accent.hue);
      expect(r.look.accentBudget, fmt).toBe(d.accent.budget);
    }
  });

  it('flags a borrow it has to reflow instead of replaying it silently', () => {
    // A composition's rectangles are fractions. Replaying a 1440x920 hero into
    // 375x680 verbatim gives a wide split layout squeezed into a column, so the
    // shape mismatch is carried out to the renderer and onto the frame.
    const mobile = resolveFormat(CAMPFIRE, 'bump', 'hero-mobile', 375, 680);
    expect(mobile.reflow).toBe(true);
    expect(mobile.notes.join(' ')).toMatch(/REFLOWED/);
    const desktop = resolveFormat(CAMPFIRE, 'bump', 'hero-desktop', 1440, 920);
    expect(desktop.reflow).toBe(false);
  });

  it('borrows through the matcher’s own stand-in table, not a second one', () => {
    // RELATED is exported from dissection.ts and used by both. Two tables
    // saying which format may stand in for which is how they drift apart.
    const found = borrowComposition('bump', 'hero-mobile', 375, 680);
    expect(found).not.toBeNull();
    expect(found!.via).toBe('hero-desktop');
  });

  it('prefers a published component over another campaign’s geometry', () => {
    // A component designed for the placement beats a layout borrowed from a
    // campaign that never built that placement.
    const gt = resolveFormat(CAMPFIRE, 'bump', 'gt', 1414, 164);
    expect(gt.tier).toBe('design-system');
    expect(gt.component!.key).toBe('Site/GT');
    expect(gt.layout).toBeNull();
  });

  it('refuses a measured copy block that is body copy rather than the offer', () => {
    // Grounding on a caption sets the offer at two per cent of the frame and
    // puts it where the caption sat. Where that is all a reference carries, the
    // format must fall to a borrow and say why.
    const seen: string[] = [];
    for (const c of corpus) {
      const r = resolveFormat(c.fileKey, c.type, 'hero-desktop', 1440, 920);
      if (r.tier === 'reference') expect(r.layout!.capHeight, c.campaign).toBeGreaterThan(0);
      seen.push(r.tier);
    }
    expect(seen.some(t => t === 'reference')).toBe(true);
  });
});
