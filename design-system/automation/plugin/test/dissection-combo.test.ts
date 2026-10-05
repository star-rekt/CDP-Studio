import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { findAsset, assetTypeForSize, dissectionCoverage, type Dissection } from '../src/campaign/dissection';
import { elementsFromAsset } from '../src/campaign/grounding';

const all = JSON.parse(readFileSync(new URL('../src/campaign/dissections.json', import.meta.url), 'utf8')) as Dissection[];
const C0060 = '6Bw7kac1iMSRaZLlNnPCeZ';
const C0058 = 'EB6Jt7yWrWT3mY3NfxpDe0';
const C0021 = 'QKGwnY2Wywxvv5viQZcN7n';

describe('three campaigns are registered and distinct', () => {
  it('all three resolve', () => {
    expect(dissectionCoverage([C0060, C0058, C0021], all).missing).toEqual([]);
  });
  it('they ground on different things, which is the point of a combo', () => {
    const ground = (k: string) => findAsset(k, 1440, 920, all)!.asset.ground!.role;
    expect(ground(C0060)).toBe('texture');       // cream paper
    expect(ground(C0058)).toBe('photo-bleed');   // full-bleed photograph
    expect(ground(C0021)).toBe('photo-bleed');
  });
  it('they set type in different colours on the hero', () => {
    const tone = (k: string) => findAsset(k, 1440, 920, all)!.asset.copy!.tone;
    expect(tone(C0060)).toBe('ink');
    expect(tone(C0058)).toBe('cream');
    expect(tone(C0021)).toBe('cream');
  });
  it('they set the offer at very different sizes', () => {
    const cap = (k: string) => findAsset(k, 1440, 920, all)!.asset.copy!.capHeight;
    expect(cap(C0060)).toBeCloseTo(0.072, 3);
    expect(cap(C0058)).toBeCloseTo(0.163, 3);    // more than twice SC26_0060
    expect(cap(C0021)).toBeCloseTo(0.141, 3);
  });
  it('they put the hero copy on opposite sides', () => {
    expect(findAsset(C0060, 1440, 920, all)!.asset.copy!.rect[0]).toBeLessThan(0.1);
    expect(findAsset(C0058, 1440, 920, all)!.asset.copy!.rect[0]).toBeGreaterThan(0.4);
    expect(findAsset(C0021, 1440, 920, all)!.asset.copy!.rect[0]).toBeGreaterThan(0.3);
  });
  it('they spend the accent differently on paid social', () => {
    expect(findAsset(C0060, 1080, 1080, all)!.asset.accent!.hue).toBe('#79AC41');
    expect(findAsset(C0058, 1080, 1080, all)!.asset.accent!.hue).toBe('#F14222');
    expect(findAsset(C0021, 1080, 1080, all)!.asset.accent!.hue).toBe('#D79503');
  });
  it('only SC26_0058 rotates its copy', () => {
    expect(findAsset(C0058, 1080, 1080, all)!.asset.copy!.rotation).toBe(3);
    expect(findAsset(C0060, 1080, 1080, all)!.asset.copy!.rotation ?? 0).toBe(0);
    expect(findAsset(C0021, 1080, 1080, all)!.asset.copy!.rotation ?? 0).toBe(0);
  });
});

describe('the flash sale under-size hero still matches by type', () => {
  it('1418x906 is recognised as a hero, not sent to the aspect fallback', () => {
    expect(assetTypeForSize(1418, 906)).toBe('hero-desktop');
    expect(findAsset(C0021, 1418, 906, all)!.matchedBy).toBe('type');
  });
});

describe('asset types a dissection records no entry for', () => {
  it('SC26_0021 grounds a GT inside its own banner class, never on its hero', () => {
    // RETARGETED. This asserted findAsset(C0021, 1414, 164) === null, which
    // encoded the gap this work closed: the old entry recorded four assets and
    // reported the board's live banner instances as sizes "which no asset size
    // matches". The full-board dissection records them -- 1:464 and 1:479 at
    // 1378x78 (text-banner) and 1:515/1:486 at 388x72 (text-banner-mobile) --
    // so a GT now grounds on a banner the campaign actually ships.
    // The assertion that mattered is the CLASS BOUNDARY, and it is kept whole:
    // the substitute must be a banner, never the 1418x906 hero.
    const gt = findAsset(C0021, 1414, 164, all)!;
    expect(gt.matchedBy).toBe('aspect');
    // compact-mobile was the expected fallback before the full pass found this
    // campaign's actual text banners. Any member of the banner class is correct;
    // what must never happen is grounding a GT on a hero.
    expect(['text-banner', 'text-banner-mobile', 'compact-mobile', 'gt', 'cb', 'cplp-tile', 'text-link'])
      .toContain(gt.asset.type);
    expect(gt.asset.type).not.toBe('hero-desktop');
    expect(gt.note).toMatch(/nearest banner shape/);
  });
  it('a 375px hero is a reported fallback on the two campaigns that record none', () => {
    // RETARGETED. SC26_0060 was in this list; the full-board dissection records
    // four hero-mobile frames on it (77:5173, 77:5353 and the two Hero Launch
    // mobiles), so it now matches by type. The fallback behaviour is unchanged
    // and is still pinned on the two campaigns whose boards carry no 375px hero.
    expect(findAsset(C0060, 375, 680, all)!.matchedBy).toBe('type');
    for (const k of [C0058, C0021]) {
      const m = findAsset(k, 375, 680, all)!;
      expect(m.matchedBy).toBe('related');
      expect(m.note).toMatch(/no hero-mobile/);
    }
  });
});

describe('each campaign builds its own composition', () => {
  it('SC26_0060 hero gives four tiles on cream', () => {
    const els = elementsFromAsset(findAsset(C0060, 1440, 920, all)!, 1440, 920);
    expect(els.filter(e => e.fill === 'image')).toHaveLength(4);
    expect(els[0].fillColor).toBe('#F5EBDF');
  });
  it('SC26_0058 hero gives one full-bleed photograph', () => {
    const els = elementsFromAsset(findAsset(C0058, 1440, 920, all)!, 1440, 920);
    expect(els.filter(e => e.fill === 'image' && e.coversFrame).length).toBeGreaterThan(0);
  });
  it('SC26_0058 social gives an accent band with a photograph in it', () => {
    const els = elementsFromAsset(findAsset(C0058, 1080, 1080, all)!, 1080, 1080);
    expect(els.some(e => e.fillColor === '#F14222')).toBe(true);
    expect(els.some(e => e.fill === 'image' && !e.coversFrame)).toBe(true);
  });
  it('SC26_0021 social gives photography and nothing else', () => {
    const els = elementsFromAsset(findAsset(C0021, 1080, 1080, all)!, 1080, 1080);
    expect(els.every(e => e.fill === 'image')).toBe(true);
  });
});
