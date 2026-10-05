import {describe,it,expect} from 'vitest';
import {leadPlan,applyLead,dominance} from '../src/campaign/lead-copy';
import derived from '../src/campaign/derived-invariants.json';
/** The offer-led binding the finished lockups have always been given. */
const offerLed=()=>({offer:'EXTRA 30% OFF',coupon:'CODE AUTUMN30',prefix:'EXTRA',urgency:'LIMITED TIME',cta:'Shop Now'});
const LOCKUPS=['Copy/Collage','Copy/Display','Copy/Ticket'];

describe('which line leads the composition',()=>{
 it('leaves every binding untouched when the offer leads',()=>{
  for(const lockup of LOCKUPS.concat('Promo/Message')){
   const plan=leadPlan('offer',lockup,'Labor Day Sale');
   expect(plan,lockup).toBeNull();
   expect(applyLead(offerLed(),plan,'EXTRA 30% OFF')).toEqual(offerLed());
  }
 });

 it('moves the sale name onto the dominant role and the offer into support',()=>{
  const v=applyLead(offerLed(),leadPlan('sale-name','Copy/Collage','Labor Day Sale'),'EXTRA 30% OFF');
  // The dominant role is the one that changed hands: the offer no longer holds it.
  expect(v.offer).toBe('Labor Day Sale');
  expect(v.urgency).toBe('EXTRA 30% OFF');
  expect(v.coupon).toBe('CODE AUTUMN30');
  expect(v.cta).toBe('Shop Now');
  const d=applyLead(offerLed(),leadPlan('sale-name','Copy/Display','Labor Day Sale'),'EXTRA 30% OFF');
  expect(d.offer).toBe('Labor Day Sale');
  expect(d.prefix).toBe('EXTRA 30% OFF');
 });

 it('keeps the offer under the name where the lockup has no third text role, and says so',()=>{
  const plan=leadPlan('sale-name','Copy/Ticket','Labor Day Sale')!;
  expect(plan.support).toBeNull();
  expect(plan.notes.join(' ')).toMatch(/no third text role/);
  const v=applyLead(offerLed(),plan,'EXTRA 30% OFF');
  expect(v.offer).toBe('Labor Day Sale\nEXTRA 30% OFF');
  // Never the CTA: overwriting it would cost the call to action.
  expect(v.cta).toBe('Shop Now');
 });

 it('names the exploration lockup slots and suppresses the EXTRA prefix and the unit',()=>{
  const plan=leadPlan('sale-name','Promo/Message','Labor Day Sale')!;
  expect(plan.lead).toBe('Amount');
  expect(plan.support).toBe('Suffix');
  expect(plan.props['Show prefix']).toBe(false);
  expect(plan.props['Show unit']).toBe(false);
 });

 it('takes the dominance from the measured corpus, never the authored number',()=>{
  const block=(derived as any).offerDominanceByCampaignType['named-sale'];
  const [lo,hi]=block.derived as [number,number];
  expect(dominance().ratio).toBe((lo+hi)/2);
  expect(dominance().ratio).not.toBe(block.authored);   // authored 1.8 is recorded as disagreeing
  // The supporting line is a fraction of the leading one, in that direction.
  const plan=leadPlan('sale-name','Copy/Collage','Labor Day Sale')!;
  expect(plan.supportRatio).toBeLessThan(1);
  expect(plan.supportRatio).toBeGreaterThan(1/hi-1e-9);
 });

 it('placeholders a sale with no name rather than binding an empty line',()=>{
  for(const name of ['','   ']){
   const plan=leadPlan('sale-name','Copy/Collage',name)!;
   expect(plan.leadText.trim().length).toBeGreaterThan(0);
   expect(plan.notes.join(' ')).toMatch(/placeholder/);
   expect(applyLead(offerLed(),plan,'EXTRA 30% OFF').offer).toBe(plan.leadText);
  }
 });

 it('degrades to the offer-led form for a lockup the role map does not name',()=>{
  expect(leadPlan('sale-name','Copy/Unmapped','Labor Day Sale')).toBeNull();
 });
});
