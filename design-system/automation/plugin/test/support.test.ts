import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { campaignSupport } from '../src/campaign/support';

const brief = (saleType: string, extra = '') =>
  `Sale Type\n${saleType}\n\nOffer\n20% off\n\nCode\nTEST20\n\nSale Name\n${extra || saleType}\n`;

describe('the three dissected promotion types are accepted', () => {
  it('a bump leads with the offer and expects a code', () => {
    const s = campaignSupport(brief('Bump (extra % off)'));
    expect(s.campaignType).toBeTruthy();   // nothing is refused: every brief classifies
    expect(s.campaignType).toBe('bump');
    expect(s.leadsWith).toBe('offer');
    expect(s.expectsCode).toBe(true);
  });
  it('a flash sale leads with the offer and expects no code', () => {
    const s = campaignSupport(brief('Flash Sale'));
    expect(s.campaignType).toBe('flash-sale');
    expect(s.leadsWith).toBe('offer');
    expect(s.expectsCode).toBe(false);
  });
  it('a named sale leads with the sale name', () => {
    const s = campaignSupport(brief('Memorial Day Sale'));
    expect(s.campaignType).toBe('named-sale');
    expect(s.leadsWith).toBe('sale-name');
  });
  it('reads the holidays the corpus actually contains', () => {
    for (const t of ['Memorial Day Sale', 'Labor Day Sale', 'LDS Campaign', 'Black Friday'])
      expect(campaignSupport(brief(t)).campaignType).toBe('named-sale');
  });
});

describe('a flash sale on a holiday is a flash sale', () => {
  it('Labor Day Weekend Flash Sale is not a named sale', () => {
    // SC26_0055 is exactly this, and it leads with the offer.
    expect(campaignSupport(brief('Labor Day Weekend Flash Sale')).campaignType).toBe('flash-sale');
  });
  it('and nor is Winter in July Flash Sale', () => {
    expect(campaignSupport(brief('Winter in July Flash Sale')).campaignType).toBe('flash-sale');
  });
});

describe('falling back rather than refusing', () => {
  it('finds the type in the sale name when Sale Type is blank', () => {
    const s = campaignSupport('Sale Type\n\nOffer\n20% off\n\nSale Name\nCHILLY20 Bump\n');
    expect(s.campaignType).toBe('bump');
  });
  it('finds it in the brief body when neither field names it', () => {
    expect(campaignSupport('Offer\n75% off\n\nThis flash sale runs for 72 hours.\n').campaignType).toBe('flash-sale');
  });
  it('builds as a bump and says so when nothing names a type', () => {
    const s = campaignSupport('Offer\n20% off\n\nCode\nTEST20\n');
    expect(s.campaignType).toBeTruthy();   // nothing is refused: every brief classifies
    expect(s.campaignType).toBe('bump');
    expect(s.message).toMatch(/No promotion type named/);
  });
  it('is not fooled by a field label sitting under a blank Sale Type', () => {
    const s = campaignSupport('Sale Type\nOffer\n20% off\n\nSale Name\nWk33 Bump\n');
    expect(s.campaignType).toBe('bump');
  });
});


describe('the detected type reaches the renderer', () => {
  const main = readFileSync(new URL('../src/main/main.ts', import.meta.url), 'utf8');
  it('grounding is set from the brief, not hardcoded to bump', () => {
    expect(main).toMatch(/setGrounding\(support\.campaignType\?\?'bump'/);
    expect(main).not.toMatch(/setGrounding\('bump'/);
  });
});

// Refusing contradicted the standing rule that missing or unsettable
// information becomes a placeholder rather than a blocked run.
describe('Spend & Save builds with a placeholder offer', () => {
  it('is accepted rather than refused', () => {
    const s = campaignSupport(brief('Spend & Save'));
    expect(s.campaignType).toBeTruthy();   // nothing is refused: every brief classifies
    expect(s.campaignType).toBe('spend-save');
  });
  it('says why the offer cannot be set as written', () => {
    const s = campaignSupport(brief('Spend & Save'));
    expect(s.placeholderOffer!.reason).toMatch(/percentage/);
  });
  it('reads the real amounts into the placeholder when the brief gives them', () => {
    const s = campaignSupport('Offer\nSpend $100, Save $25 on select gear\n');
    expect(s.campaignType).toBeTruthy();   // nothing is refused: every brief classifies
    expect(s.placeholderOffer!.shows).toBe('SPEND $100 SAVE $25');
    expect(s.message).toMatch(/SPEND \$100 SAVE \$25/);
  });
  it('falls back to a visible TK when the amounts are missing', () => {
    expect(campaignSupport(brief('Spend & Save')).placeholderOffer!.shows).toBe('SPEND $TK SAVE $TK');
  });
  it('still leads with the offer and expects a code', () => {
    const s = campaignSupport(brief('Spend & Save'));
    expect(s.leadsWith).toBe('offer');
    expect(s.expectsCode).toBe(true);
  });
  it('no longer borrows a family, now that a spend-save campaign is dissected', async () => {
    // This asserted NEAREST_FAMILY['spend-save'] === 'bump'. SC26_0015 is now in
    // the corpus with a DOLLAR offer, so borrowing a bump's percentage lockup is
    // the wrong answer and the entry is gone. The map remains for a type the
    // corpus genuinely carries no campaign of.
    const { NEAREST_FAMILY } = await import('../src/campaign/grounding');
    const { Grounding } = await import('../src/campaign/grounding');
    expect(NEAREST_FAMILY['spend-save']).toBeUndefined();
    const g = new Grounding('spend-save');
    expect(g.nearest!.campaignType).toBe('spend-save');
    expect(g.nearest!.exact).toBe(true);
  });
});

// A dollar amount cannot be set in a percentage lockup either, but it says
// nothing about the promotion type, so only the offer is placeheld.
describe('a dollar-off offer is placeheld without changing the type', () => {
  const dollars = (offer: string) => `Sale Type: Bump\nOffer: ${offer}\nCode: SAVE50\n`;
  it('reads the amount and the minimum into the placeholder', () => {
    const s = campaignSupport(dollars('$50 off orders over $200'));
    expect(s.campaignType).toBe('bump');
    expect(s.placeholderOffer!.shows).toBe('$50 OFF $200+');
    expect(s.message).toMatch(/\$50 OFF \$200\+/);
  });
  it('omits the minimum when the brief states none', () => {
    expect(campaignSupport(dollars('$25 off select styles')).placeholderOffer!.shows).toBe('$25 OFF');
  });
  it('leaves a percentage offer alone even when it names a dollar threshold', () => {
    const s = campaignSupport(dollars('Extra 20% off orders over $200'));
    expect(s.campaignType).toBe('bump');
    expect(s.placeholderOffer).toBeUndefined();
    expect(s.message).toBe('');
  });
  it('still reports the bump fallback when no type is named', () => {
    const s = campaignSupport('Offer: $50 off orders over $200\nCode: SAVE50\n');
    expect(s.message).toMatch(/No promotion type named/);
    expect(s.placeholderOffer!.shows).toBe('$50 OFF $200+');
  });
});

// expectsCode is the classification the planner's required-field check reads, so
// the whole matrix is pinned in one place rather than a type at a time: adding a
// promotion type without deciding this silently inherits a refusal or loses one.
describe('expectsCode is reported for every promotion type', () => {
  it('reports it for all four, by what the artwork lockup carries', () => {
    expect(
      (['Bump (extra % off)', 'Memorial Day Sale', 'Flash Sale', 'Spend & Save'] as const).map(
        t => [campaignSupport(brief(t)).campaignType, campaignSupport(brief(t)).expectsCode],
      ),
    ).toEqual([['bump', true], ['named-sale', false], ['flash-sale', false], ['spend-save', true]]);
  });
  it('reports it on the bump fallback when the brief names no type at all', () => {
    // An unnamed brief builds as a bump, so it must inherit the bump answer
    // rather than undefined, which the planner's !== false test would wave through.
    expect(campaignSupport('Offer\n20% off\n').expectsCode).toBe(true);
  });
});

// "Sale Type" and "Sale Name" contain the word that identifies a named sale.
describe('field labels are not mistaken for content', () => {
  it('a blank Sale Type does not read as a named sale', () => {
    const s = campaignSupport('Sale Type\n\nOffer\n20% off\n\nCode\nTEST20\n');
    expect(s.campaignType).toBe('bump');
    expect(s.message).toMatch(/No promotion type named/);
  });
  it('a brief mentioning only "Sale Name" as a label still defaults to bump', () => {
    expect(campaignSupport('Sale Name\n\nOffer\n20% off\n').campaignType).toBe('bump');
  });
  it('but a real named sale in the body is still found', () => {
    expect(campaignSupport('Offer\n60% off\n\nOur Memorial Day Sale runs all weekend.\n').campaignType)
      .toBe('named-sale');
  });
});

describe('corner radii reach the generated outlines', () => {
  const all = JSON.parse(readFileSync(new URL('../src/campaign/dissections.json', import.meta.url), 'utf8'));
  it('every signature device states a radius, including zero', () => {
    for (const c of all) {
      const sig = c.direction.signatureDevice;
      if (!sig) continue;
      expect(sig.cornerRadius, c.campaign).toBeTypeOf('number');
    }
  });
  it('the rounded campaigns carry their measured radius', () => {
    const r = (n: string) => all.find((c: any) => c.campaign.includes(n)).direction.signatureDevice.cornerRadius;
    expect(r('SC26_0060')).toBe(28);
    expect(r('SC26_0054')).toBe(32);
    expect(r('SC26_0058')).toBe(14);
  });
  it('a sharp campaign records zero deliberately, with a reason', () => {
    const c = all.find((x: any) => x.campaign.includes('SC26_0049'));
    expect(c.direction.signatureDevice.cornerRadius).toBe(0);
    expect(c.direction.signatureDevice.cornerRadiusNote).toMatch(/choice, not a missing value/);
  });
  it('the replay and the notch both apply it', () => {
    const replay = readFileSync(new URL('../src/main/replay.ts', import.meta.url), 'utf8');
    expect(replay).toMatch(/if\(e\.radius!=null&&e\.radius>0\)v\.cornerRadius=e\.radius/);
    expect(replay).toMatch(/if\(rad>0\)v\.cornerRadius=rad/);
  });
  it('the signature no longer nulls the radius it was given', () => {
    const g = readFileSync(new URL('../src/campaign/grounding.ts', import.meta.url), 'utf8');
    expect(g).not.toMatch(/el\.radius = null/);
    expect(g).toMatch(/if \(dev\.cornerRadius !== undefined\) el\.radius = dev\.cornerRadius/);
  });
});
