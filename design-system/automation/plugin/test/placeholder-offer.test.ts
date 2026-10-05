import {describe,it,expect} from 'vitest';
import {readDraft,planCampaign} from '../src/campaign/planner';
import {campaignSupport} from '../src/campaign/support';
import {readFileSync} from 'node:fs';

const brief=(saleType:string,offer:string,code='SAVE25')=>`Sale Name: ${code} Campaign
Sale Type: ${saleType}
Offer: ${offer}
Code: ${code}
Dates: 10/2 - 10/5
Site Assets: HP Hero
`;
const spend=brief('Spend & Save','Spend $100, Save $25');
const dollars=brief('Bump','$50 off orders over $200','SAVE50');
const percent=brief('Bump','Extra 20% off select styles','SAVE20');
const note=/placeholder copy reading/;

// Relaxing the offer requirement for a placeholder is only safe if it stayed
// exactly as strict everywhere else. These pin the half that must not move.
describe('the missing-offer error is untouched where no placeholder exists',()=>{
 it('a bump with a blank Offer line still refuses by name',()=>{
  const d=readDraft(brief('Bump',''));
  expect(d.fields.offer).toBe('');
  expect(campaignSupport(brief('Bump','')).placeholderOffer).toBeUndefined();
  expect(()=>planCampaign(d)).toThrow('Missing Bump campaign fields: percentage offer.');
 });
 it('and still names every blank field together, offer included',()=>{
  const d=readDraft(brief('Bump',''));d.fields.name='';d.fields.dates='';
  expect(()=>planCampaign(d)).toThrow('Missing Bump campaign fields: campaign name, percentage offer, date copy.');
 });
 it('a dollar-off brief still requires its name, code and dates',()=>{
  // The implementer checked this on Spend & Save only; the dollar-off path
  // reaches the same guard by a different branch.
  for(const key of ['name','code','dates'] as const){
   const d=readDraft(dollars);d.fields[key]='';
   expect(()=>planCampaign(d)).toThrow('Missing Bump campaign fields');
  }
 });
});

describe('percentage validation is unchanged for a percentage offer',()=>{
 const shaped=(bad:string)=>{const d=readDraft(percent);d.fields.offer=bad;return d;};
 it('rejects anything that is not a bare percentage, with the shape message',()=>{
  for(const bad of ['20','%20','20 %',' 20% ','20%%','1 2%','20 percent','abc%','.5%','20%off'])
   expect(()=>planCampaign(shaped(bad)),bad).toThrow('Bump offer must be a percentage such as 20%.');
 });
 it('rejects out-of-range percentages with the range message, not the shape one',()=>{
  for(const bad of ['0%','0.0%','100%','120%','999%'])
   expect(()=>planCampaign(shaped(bad)),bad).toThrow('Use an offer above 0% and below 100%.');
 });
 it('accepts the in-range boundaries and decimals it always accepted',()=>{
  for(const good of ['0.5%','1%','12.5%','20%','99%','99.9%'])
   expect(()=>planCampaign(shaped(good)),good).not.toThrow();
 });
 it('no longer tells the author to find a different renderer',()=>{
  // The old message sent Spend & Save briefs away; the placeholder path is the answer now.
  expect(()=>planCampaign(shaped('20'))).not.toThrow(/different campaign renderer/);
 });
});

describe('a placeholder offer does not loosen the percentage rules',()=>{
 const typed=(over:string)=>{const d=readDraft(spend);d.fields.offer=over;return d;};
 it('a malformed percentage typed over the placeholder throws the shape message',()=>{
  // Asserting the message matters: a bare toThrow() passes on any unrelated guard.
  for(const bad of ['abc%','20%%','1 2%'])
   expect(()=>planCampaign(typed(bad)),bad).toThrow('Bump offer must be a percentage such as 20%.');
 });
 it('an out-of-range percentage typed over the placeholder throws the range message',()=>{
  for(const bad of ['0%','100%','120%'])
   expect(()=>planCampaign(typed(bad)),bad).toThrow('Use an offer above 0% and below 100%.');
 });
 it('a corrected percentage builds and drops the placeholder note',()=>{
  const p=planCampaign(typed('25%'));
  expect(p.fields.offer).toBe('25%');
  expect(p.issues.some(i=>note.test(i))).toBe(false);
 });
 it('the field-length cap still applies on the placeholder path',()=>{
  expect(()=>planCampaign(typed('$'.repeat(600)))).toThrow('Campaign field too long: offer');
 });
});

// A brief that declares both a Spend & Save type and a percentage offer is the
// case where a reversed precedence in readDraft would go unnoticed.
describe('a declared percentage outranks the placeholder',()=>{
 const both=brief('Spend & Save','Extra 20% off select styles');
 it('reads the percentage, not the placeholder text',()=>{
  expect(campaignSupport(both).placeholderOffer!.shows).toBe('SPEND $TK SAVE $TK');
  expect(readDraft(both).fields.offer).toBe('20%');
 });
 it('and reports no placeholder, because nothing was placeheld',()=>{
  const p=planCampaign(readDraft(both));
  expect(p.issues.some(i=>note.test(i))).toBe(false);
  expect(p.issues.some(i=>/TK/.test(i))).toBe(false);
 });
});

describe('the placeholder reaches the report exactly once and never blocks',()=>{
 it('one note per plan, carrying the reason and the visible text',()=>{
  const p=planCampaign(readDraft(spend));
  const hits=p.issues.filter(i=>note.test(i));
  expect(hits).toHaveLength(1);
  expect(hits[0]).toContain('SPEND $100 SAVE $25');
  expect(hits[0]).toMatch(/cannot be set in it/);
 });
 it('the note never reads as empty copy, even if the offer field is cleared',()=>{
  const d=readDraft(spend);d.fields.offer='';
  const p=planCampaign(d);
  expect(p.issues.some(i=>/reading ""/.test(i))).toBe(false);
  expect(p.issues.some(i=>i.includes('SPEND $100 SAVE $25'))).toBe(true);
 });
 it('nothing is pushed onto blockingIssues',()=>{
  for(const b of [spend,dollars])
   expect(planCampaign(readDraft(b)).blockingIssues.some(i=>note.test(i)),b).toBe(false);
 });
});

// The shipped fixture is the brief that was refused outright, so it is the one
// that proves the whole run now completes rather than only the guard relaxing.
describe('the shipped Spend & Save fixture builds end to end',()=>{
 const text=readFileSync(new URL('../docs/fixtures/spend-save-brief.txt',import.meta.url),'utf8');
 it('plans without throwing and produces assets',()=>{
  const p=planCampaign(readDraft(text));
  expect(p.assets.length).toBeGreaterThan(0);
  expect(p.fields.offer).toBe('SPEND $100 SAVE $25');
 });
 it('carries one replaceable note and nothing blocking',()=>{
  const p=planCampaign(readDraft(text));
  expect(p.issues.filter(i=>note.test(i))).toHaveLength(1);
  expect(p.blockingIssues.some(i=>/SPEND/.test(i))).toBe(false);
 });
 it('the percentage fixture beside it is byte-for-byte unaffected',()=>{
  // If the placeholder branch leaked into the normal path, this is where it shows.
  const p=planCampaign(readDraft(readFileSync(new URL('../docs/fixtures/bump-brief.txt',import.meta.url),'utf8')));
  expect(p.fields.offer).toBe('20%');
  expect(p.issues.some(i=>note.test(i))).toBe(false);
  expect(p.assets.length).toBeGreaterThan(0);
 });
});

describe('placeholder text survives the brief wordings merchants use',()=>{
 const cases:[string,string][]=[
  ['Spend $100, Save $25','SPEND $100 SAVE $25'],
  ['Spend $1,000, Save $250','SPEND $1,000 SAVE $250'],
  ['Save $25 when you spend $100','SPEND $100 SAVE $25'],
  ['$50 off orders over $200','$50 OFF $200+'],
  ['$25 off select styles','$25 OFF'],
  ['Save $50 on orders of $150','$50 OFF $150+'],
 ];
 it('each one plans and carries its own amounts through to the plan',()=>{
  for(const [offer,shows] of cases){
   const b=brief('Bump',offer);
   const p=planCampaign(readDraft(b));
   expect(p.fields.offer,offer).toBe(shows);
   expect(p.issues.some(i=>i.includes(shows)),offer).toBe(true);
  }
 });
 it('a Spend & Save with no amounts at all builds on the visible TK',()=>{
  const b=brief('Spend & Save','on select gear');
  const p=planCampaign(readDraft(b));
  expect(p.fields.offer).toBe('SPEND $TK SAVE $TK');
  expect(p.issues.some(i=>i.includes('SPEND $TK SAVE $TK'))).toBe(true);
 });
});
