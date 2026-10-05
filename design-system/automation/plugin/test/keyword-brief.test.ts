import { it, expect, describe } from 'vitest';
import { readFileSync } from 'node:fs';
import { readDraft, planCampaign } from '../src/campaign/planner';

// A brief written without "Section N -" headings, which is how most arrive.
// The parser adapts to the brief; the brief is not rewritten for the parser.
const source = readFileSync('docs/fixtures/keyword-sections-brief.txt', 'utf8');
const plan = planCampaign(readDraft(source));
const emails = plan.assets.filter(a => a.channel === 'Email' && a.viewport === 'Desktop');

describe('a brief that names modules by keyword alone', () => {
  it('builds rather than refusing', () => {
    expect(plan.blockingIssues).toEqual([]);
  });
  it('recognises a bare Hero inside a send as the email hero, not the site hero', () => {
    expect(emails[0].modules.map(m => m.label)).toContain('Hero');
    expect(emails[0].modules.find(m => m.label === 'Hero')!.kind).toBe('hero');
  });
  it('recognises Brand Tiles and Product Recs with no Section prefix', () => {
    expect(emails[0].modules.map(m => m.kind)).toContain('brands');
    expect(emails[1].modules.map(m => m.kind)).toContain('products');
  });
  it('maps a bestsellers section onto the product layout', () => {
    const m = emails[2].modules.find(x => /Bestsellers/i.test(x.label));
    expect(m!.kind).toBe('products');
  });
  it('builds an unrecognised section as a hero instead of refusing', () => {
    const m = emails[3].modules.find(x => /Never Seen/i.test(x.label));
    expect(m!.kind).toBe('hero');
    expect(m!.unresolved.join(' ')).toContain('not recognised');
    expect(plan.blockingIssues).toEqual([]);
  });
  it('gives a send with no named sections a placeholder hero and says so', () => {
    const bare = planCampaign(readDraft(source.replace(/^Section 1 - Something.*$/m, '')))
      .assets.filter(a => a.channel === 'Email' && a.viewport === 'Desktop')[3];
    expect(bare.modules).toHaveLength(1);
    expect(bare.modules[0].label).toContain('placeholder');
    expect(bare.modules[0].kind).toBe('hero');
  });
  it('keeps the site HP Hero separate from the email heroes', () => {
    expect(plan.assets.some(a => a.channel === 'Site' && a.placement === 'HP Hero')).toBe(true);
  });
  it('does not mistake a module headline for a module heading', () => {
    // "Extra 20% Off Your Top Picks" is copy inside a module, not its name.
    const withCopy = source.replace('Product Recs', 'Product Recs\nExtra 20% Off Your Top Picks');
    const p = planCampaign(readDraft(withCopy));
    const labels = p.assets.filter(a => a.channel === 'Email').flatMap(a => a.modules.map(m => m.label));
    expect(labels).not.toContain('Extra 20% Off Your Top Picks');
  });
});
