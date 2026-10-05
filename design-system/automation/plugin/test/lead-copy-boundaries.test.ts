// Independent probes on the named-sale lead: the unchanged-offer guarantee, the
// boundaries of the brief's sale name, and the ways the role map could be wrong
// without any renderer complaining. Nothing here renders -- what a lockup does
// with the roles it is handed is a Figma question, so these assert the handoff.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { leadPlan, applyLead, dominance } from '../src/campaign/lead-copy';
import authored from '../src/campaign/lead-copy.json';
import derived from '../src/campaign/derived-invariants.json';
import { campaignSupport } from '../src/campaign/support';
import { briefSaleName } from '../src/main/exploration-render';
import { catalog, part } from '../src/library/parts';

const FINISHED = readFileSync('src/main/finished-render.ts', 'utf8');
const EXPLORATION = readFileSync('src/main/exploration-render.ts', 'utf8');
const MAP = (authored.leads as Record<string, any>)['sale-name'].lockups as Record<string, any>;
/** The roles finished-render actually binds, in the order its applyLead call lists them. */
const BOUND = ['offer', 'coupon', 'prefix', 'urgency', 'cta'];
const offerLed = () => ({ offer: 'EXTRA 30% OFF', coupon: 'CODE AUTUMN30', prefix: 'EXTRA', urgency: 'LIMITED TIME', cta: 'Shop Now' });
const OFFER_LINE = 'EXTRA 30% OFF';
const FINISHED_LOCKUPS = ['Copy/Collage', 'Copy/Display', 'Copy/Ticket'];

describe('the offer-led path is untouched', () => {
  it('returns the caller its own object, so an offer-led build cannot differ at all', () => {
    for (const lockup of Object.keys(MAP).concat('Copy/Unmapped')) {
      const values = offerLed();
      expect(applyLead(values, leadPlan('offer', lockup, 'Memorial Day Sale'), OFFER_LINE), lockup).toBe(values);
    }
  });

  it('refuses a leadsWith it does not know rather than throwing or half-applying', () => {
    // A brief classified by a future promotion type, or a value that lost its
    // case somewhere, must degrade to the offer-led form.
    for (const bad of ['', ' ', 'Offer', 'Sale-Name', 'sale name', 'saleName', undefined, null, 0, {}, []]) {
      const values = offerLed();
      const plan = leadPlan(bad as never, 'Copy/Collage', 'Memorial Day Sale');
      expect(plan, JSON.stringify(bad)).toBeNull();
      expect(applyLead(values, plan, OFFER_LINE)).toBe(values);
    }
  });

  it('leaves the authored map with no offer-led reassignment to read', () => {
    // leads.offer is null on purpose: the moment it holds a lockup table, every
    // bump and flash sale starts moving copy between roles.
    expect((authored.leads as Record<string, unknown>).offer).toBeNull();
  });
});

describe('the sale-name binding moves copy without losing any', () => {
  it('never mutates the binding it was given', () => {
    for (const lockup of FINISHED_LOCKUPS) {
      const values = offerLed();
      applyLead(values, leadPlan('sale-name', lockup, 'Memorial Day Sale'), OFFER_LINE);
      expect(values, lockup).toEqual(offerLed());
    }
  });

  it('keeps exactly the slots the lockup binds -- no new role, none dropped', () => {
    for (const lockup of FINISHED_LOCKUPS) {
      const out = applyLead(offerLed(), leadPlan('sale-name', lockup, 'Memorial Day Sale'), OFFER_LINE);
      expect(Object.keys(out).sort(), lockup).toEqual(BOUND.slice().sort());
    }
  });

  it('keeps the coupon and the call to action out of the reassignment', () => {
    for (const lockup of FINISHED_LOCKUPS) {
      const out = applyLead(offerLed(), leadPlan('sale-name', lockup, 'Memorial Day Sale'), OFFER_LINE);
      expect(out.coupon, lockup).toBe('CODE AUTUMN30');
      expect(out.cta, lockup).toBe('Shop Now');
    }
    for (const [lockup, m] of Object.entries(MAP)) {
      expect([m.lead, m.support], lockup).not.toContain('cta');
      expect([m.lead, m.support], lockup).not.toContain('CTA');
      expect([m.lead, m.support], lockup).not.toContain('coupon');
    }
  });

  it('still carries the offer somewhere, and the name exactly once', () => {
    // The demotion must not become a deletion: a hero with no offer on it is a
    // worse failure than a hero that leads with the wrong line.
    for (const lockup of FINISHED_LOCKUPS) {
      const out = applyLead(offerLed(), leadPlan('sale-name', lockup, 'Memorial Day Sale'), OFFER_LINE);
      const text = Object.values(out).filter(v => typeof v === 'string').join('\u0000');
      expect(text, lockup).toContain(OFFER_LINE);
      expect(text.split('Memorial Day Sale').length - 1, lockup).toBe(1);
    }
  });

  it('assigns the leading line to a dominant slot, never a secondary one', () => {
    // Copy/* set their offer largest and Offer/Lockup sets its Amount largest;
    // a lead pointed anywhere else sets the sale name small and still "works".
    for (const [lockup, m] of Object.entries(MAP)) {
      expect(['offer', 'Amount'], lockup).toContain(m.lead);
      expect(m.support, lockup).not.toBe(m.lead);
    }
  });

  it('is idempotent, so a second pass cannot compound the concatenation', () => {
    for (const lockup of FINISHED_LOCKUPS) {
      const plan = leadPlan('sale-name', lockup, 'Memorial Day Sale');
      const once = applyLead(offerLed(), plan, OFFER_LINE);
      expect(applyLead(once, plan, OFFER_LINE), lockup).toEqual(once);
    }
  });
});

describe('the role map answers for the lockups the renderers ask about', () => {
  it('maps every finished lockup key the renderer can choose', () => {
    // Taken from finished-render rather than retyped: a fourth recipe added
    // there with no entry here renders a named sale as a bump, silently.
    const keys = /\[\s*'(Copy\/[^']+)'\s*,\s*'(Copy\/[^']+)'\s*,\s*'(Copy\/[^']+)'\s*\]/.exec(FINISHED);
    expect(keys, 'finished-render lockup key table').not.toBeNull();
    expect(keys!.slice(1, 4)).toEqual(FINISHED_LOCKUPS);
    for (const k of keys!.slice(1, 4)) expect(MAP[k], k).toBeTruthy();
    expect(MAP[/leadPlan\(grounding\(\)\.leadsWith,'([^']+)'/.exec(EXPLORATION)![1]]).toBeTruthy();
  });

  it('names only roles the finished binding passes', () => {
    const call = FINISHED.split('\n').find(l => l.includes('applyLead('))!;
    for (const role of BOUND) expect(call, role).toContain(role + ':');
    for (const [lockup, m] of Object.entries(MAP)) {
      if (!FINISHED_LOCKUPS.includes(lockup)) continue;
      for (const role of [m.lead, m.support].filter(Boolean)) expect(BOUND, lockup + ' ' + role).toContain(role);
    }
  });

  it('names real Offer/Lockup slots and real boolean props for the exploration lockup', () => {
    const m = MAP['Promo/Message'];
    const slots = catalog['SC/v1/Offer/Lockup'].children;
    for (const role of [m.lead, m.support].filter(Boolean)) expect(slots, role).toContain(role);
    // The props bag is flat but lands on two components; each key must be a
    // boolean prop of one of them, or part() throws at render time.
    for (const [k, v] of Object.entries(m.props ?? {})) {
      expect(typeof v, k).toBe('boolean');
      const on = ['SC/v1/Offer/Lockup', 'SC/v1/Offer/Amount'].find(f => k in catalog[f].props);
      expect(on, k).toBeTruthy();
      expect(() => part(on!, { [k]: v })).not.toThrow();
    }
  });
});

describe('a brief with no usable sale name degrades to a placeholder', () => {
  it('placeholders blank, whitespace and non-breaking-space names', () => {
    for (const name of ['', ' ', '\n\t ', ' ', ' \n']) {
      const plan = leadPlan('sale-name', 'Copy/Collage', name)!;
      expect(plan.leadText, JSON.stringify(name)).toBe(authored.placeholder);
      expect(plan.notes.join(' ')).toMatch(/placeholder/i);
      expect(plan.leadText.trim().length).toBeGreaterThan(0);
    }
  });

  it('keeps a short or odd name rather than mistaking it for blank', () => {
    for (const name of ['0', 'LDS', 'false'])
      expect(leadPlan('sale-name', 'Copy/Collage', name)!.leadText, name).toBe(name);
  });

  it('trims the name it sets, so a pasted brief does not indent the hero', () => {
    const plan = leadPlan('sale-name', 'Copy/Collage', '  Memorial Day Sale \n')!;
    expect(plan.leadText).toBe('Memorial Day Sale');
    expect(plan.notes.join(' ')).not.toMatch(/placeholder/i);
  });

  it('reads the placeholder from the data file, never from a renderer', () => {
    expect(authored.placeholder.trim().length).toBeGreaterThan(0);
    for (const src of [FINISHED, EXPLORATION]) expect(src).not.toContain(authored.placeholder);
  });

  it('counts the name readDraft derives from a coupon code as no name', () => {
    // A hero that leads with "MEM25 Bump" is a copy error, so the derived form
    // must reach the placeholder instead.
    expect(briefSaleName({ name: 'MEM25 Bump', code: 'MEM25' } as never)).toBe('');
    expect(briefSaleName({ name: 'Bump campaign', code: '' } as never)).toBe('');
    expect(briefSaleName({ name: 'Memorial Day Sale', code: 'MEM25' } as never)).toBe('Memorial Day Sale');
    // A real name that merely contains the word must survive.
    expect(briefSaleName({ name: 'Labor Day Bump', code: 'LDS' } as never)).toBe('Labor Day Bump');
    expect(leadPlan('sale-name', 'Copy/Collage', briefSaleName({ name: 'MEM25 Bump', code: 'MEM25' } as never))!.leadText)
      .toBe(authored.placeholder);
  });
});

describe('the dominance is measured, and cannot arrive as NaN', () => {
  it('survives every block in the measured table, including the prose one', () => {
    // offerDominanceByCampaignType.bump records a sentence, not a number. A
    // ratio read from it must not become NaN -- that reaches a font size.
    for (const key of Object.keys((derived as any).offerDominanceByCampaignType).concat('no-such-type')) {
      const d = dominance(key);
      expect(Number.isFinite(d.ratio), key).toBe(true);
      expect(d.ratio, key).toBeGreaterThan(0);
    }
  });

  it('points dominanceFrom at a block with numeric evidence', () => {
    const block = (derived as any).offerDominanceByCampaignType[authored.dominanceFrom];
    expect(block, authored.dominanceFrom).toBeTruthy();
    const d = block.derived;
    expect(Array.isArray(d) ? d.every((x: unknown) => typeof x === 'number') : typeof d === 'number').toBe(true);
    expect(block.n).toBeGreaterThan(0);
  });

  it('keeps the supporting line inside the measured range and below the lead', () => {
    const [lo, hi] = (derived as any).offerDominanceByCampaignType['named-sale'].derived as [number, number];
    for (const lockup of Object.keys(MAP)) {
      const r = leadPlan('sale-name', lockup, 'Memorial Day Sale')!.supportRatio;
      expect(Number.isFinite(r), lockup).toBe(true);
      expect(r, lockup).toBeLessThan(1);
      expect(r, lockup).toBeGreaterThanOrEqual(1 / hi - 1e-9);
      expect(r, lockup).toBeLessThanOrEqual(1 / lo + 1e-9);
    }
  });

  it('leaves no dominance number in either renderer', () => {
    for (const src of [FINISHED, EXPLORATION]) {
      expect(src).toMatch(/leadPlan\(/);
      expect(src).not.toMatch(/1\.33|1\.69|1\.51/);
      expect(src).not.toMatch(/supportRatio\s*[:=]\s*[\d.]/);
    }
    expect(FINISHED).toMatch(/lead\.supportRatio/);
  });
});

describe('a real brief reaches the named-sale form', () => {
  const brief = (type: string, name: string) =>
    `Sale Type: ${type}\nSale Name: ${name}\nOffer: 25%\nCode: MEM25\nDates: May 20 - May 27\n`;
  it('leads with the name for the fixture and for each holiday form', () => {
    const fixture = readFileSync('docs/fixtures/named-sale-brief.txt', 'utf8');
    for (const text of [fixture, brief('Memorial Day Sale', 'Memorial Day Sale'), brief('LDS Campaign', 'LDS')]) {
      expect(campaignSupport(text).leadsWith).toBe('sale-name');
      for (const lockup of FINISHED_LOCKUPS) {
        const plan = leadPlan(campaignSupport(text).leadsWith!, lockup, 'Memorial Day Sale')!;
        expect(plan, lockup).not.toBeNull();
        expect(applyLead(offerLed(), plan, OFFER_LINE).offer, lockup).not.toBe(offerLed().offer);
      }
    }
  });

  it('leaves a bump, a flash sale and an unclassified brief exactly as they were', () => {
    for (const text of [brief('Bump (extra % off)', 'MEM25 Bump'), brief('Flash Sale', 'Winter in July'),
                        'Offer: 25%\nCode: MEM25\n']) {
      const s = campaignSupport(text);
      expect(s.leadsWith).toBe('offer');
      for (const lockup of FINISHED_LOCKUPS.concat('Promo/Message')) {
        const values = offerLed();
        expect(applyLead(values, leadPlan(s.leadsWith!, lockup, 'Winter in July'), OFFER_LINE), lockup).toBe(values);
      }
    }
  });
});
