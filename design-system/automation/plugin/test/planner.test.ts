import {describe,it,expect} from 'vitest';
import {readDraft,planCampaign} from '../src/campaign/planner';
import {campaignSupport} from '../src/campaign/support';

const brief=(saleType:string,offer:string,code:string)=>`Sale Name: ${code} Campaign
Sale Type: ${saleType}
Offer: ${offer}
Code: ${code}
Dates: 10/2 - 10/5
Site Assets: HP Hero
`;
const spend=brief('Spend & Save','Spend $100, Save $25','SAVE25');
const dollars=brief('Bump','$50 off orders over $200','SAVE50');
const percent=brief('Bump','Extra 20% off select styles','SAVE20');

// Refusing an offer the lockup cannot set as a percentage wasted the whole run.
// A placeholder the author can see and replace is the standing rule.
describe('offers the lockup cannot set are placeheld, not refused',()=>{
 it('a Spend & Save brief plans and carries the dollar amounts as the offer',()=>{
  const d=readDraft(spend);
  expect(d.fields.offer).toBe('SPEND $100 SAVE $25');
  const p=planCampaign(d);
  expect(p.fields.offer).toBe('SPEND $100 SAVE $25');
  expect(p.issues.some(i=>i.includes('SPEND $100 SAVE $25')&&/replace/i.test(i))).toBe(true);
 });
 it('a dollar-off brief plans and keeps its promotion type',()=>{
  const s=campaignSupport(dollars);
  expect(s.campaignType).toBe('bump');
  expect(s.placeholderOffer!.shows).toBe('$50 OFF $200+');
  const d=readDraft(dollars);
  expect(d.fields.offer).toBe('$50 OFF $200+');
  expect(planCampaign(d).issues.some(i=>i.includes('$50 OFF $200+'))).toBe(true);
 });
 it('says why in the report rather than in a thrown error',()=>{
  expect(planCampaign(readDraft(spend)).issues.some(i=>/cannot be set in it/.test(i))).toBe(true);
  expect(planCampaign(readDraft(spend)).blockingIssues.some(i=>/SPEND/.test(i))).toBe(false);
 });
});

describe('a percentage offer is unchanged',()=>{
 it('still reads as a bare percentage and plans',()=>{
  const d=readDraft(percent);
  expect(d.fields.offer).toBe('20%');
  expect(planCampaign(d).issues.some(i=>/placeholder copy reading/.test(i))).toBe(false);
 });
 it('rejects a percentage outside 0-100 and a malformed one',()=>{
  for(const bad of ['120%','0%','abc%','20']){const d=readDraft(percent);d.fields.offer=bad;expect(()=>planCampaign(d)).toThrow();}
 });
 it('rejects a malformed percentage typed over a placeholder offer too',()=>{
  // The percentage rules follow the percent sign, not the placeholder's text.
  for(const bad of ['120%','0%','abc%']){const d=readDraft(spend);d.fields.offer=bad;expect(()=>planCampaign(d)).toThrow();}
  const d=readDraft(spend);d.fields.offer='25%';expect(()=>planCampaign(d)).not.toThrow();
 });
 it('lets the author correct the placeholder to another dollar figure',()=>{
  const d=readDraft(spend);d.fields.offer='SPEND $100 SAVE $30';
  const p=planCampaign(d);
  expect(p.fields.offer).toBe('SPEND $100 SAVE $30');
  expect(p.issues.some(i=>i.includes('SPEND $100 SAVE $30'))).toBe(true);
 });
 it('still requires a name, code and dates',()=>{
  for(const key of ['name','code','dates'] as const){const d=readDraft(spend);d.fields[key]='';expect(()=>planCampaign(d)).toThrow('Missing Bump campaign fields');}
 });
});

// The code requirement follows campaignSupport's own classification rather than
// being demanded of every promotion. Spend & Save redeems at the cart, so it
// keeps the requirement above; a named sale's artwork carries no code at all.
describe('a coupon code is required only where the promotion expects one',()=>{
 const named=`Sale Name: Memorial Day Sale
Sale Type: Memorial Day Sale
Offer: 25% off select styles
Dates: 10/2 - 10/5
Site Assets: HP Hero
`;
 it('plans a named sale with no Code line at all',()=>{
  expect(campaignSupport(named).expectsCode).toBe(false);
  const d=readDraft(named);
  expect(d.fields.code).toBe('');
  expect(()=>planCampaign(d)).not.toThrow();
 });
 it('adds no note about the code it never expected',()=>{
  expect(planCampaign(readDraft(named)).issues.some(i=>/coupon code/i.test(i))).toBe(false);
 });
 it('plans a flash sale with no Code line either',()=>{
  const flash=named.replace(/Memorial Day Sale/g,'Flash Sale');
  expect(campaignSupport(flash).expectsCode).toBe(false);
  expect(()=>planCampaign(readDraft(flash))).not.toThrow();
 });
 it('still refuses a bump and a Spend & Save that redeem a coupon at the cart',()=>{
  // Narrowing the refusal must not widen to the types campaignSupport reports
  // expectsCode true for; their cart cannot apply a discount without the code.
  for(const b of [percent.replace('Code: SAVE20','Code:'),spend.replace('Code: SAVE25','Code:')]){
   expect(campaignSupport(b).expectsCode).toBe(true);
   expect(()=>planCampaign(readDraft(b))).toThrow(/coupon code/);
  }
 });
 it('refuses a bump whose Code line is only whitespace, as if it were absent',()=>{
  expect(()=>planCampaign(readDraft(percent.replace('Code: SAVE20','Code:    ')))).toThrow(/coupon code/);
 });
});

// A brief leaves a field blank by typing the label and nothing after the colon.
// Reading the line beneath it took the next field's own declaration as the value.
describe('an empty inline field reads as empty, not as the line beneath it',()=>{
 it('returns nothing for any blank colon field, whatever follows it',()=>{
  const blank=`Sale Name: CHILLY20 Bump
Sale Type: Bump
Offer: Extra 20% off select styles
Code:
Dates: 10/2 - 10/5
Categories: Camp & Hike
Site Assets: HP Hero
`;
  expect(readDraft(blank).fields.code).toBe('');
  const noDates=blank.replace('Code:\n','Code: SAVE20\n').replace('Dates: 10/2 - 10/5','Dates:');
  expect(readDraft(noDates).fields.dates).toBe('');
  expect(readDraft(noDates).fields.code).toBe('SAVE20');
 });
 it('still reads the next-line form, which carries no colon',()=>{
  expect(readDraft('Sale Name: CHILLY20 Bump\nCode\nSAVE20\nDates\n10/2 - 10/5\n').fields.code).toBe('SAVE20');
 });
 it('rejects the line beneath by its shape, not by a list of known labels',()=>{
  // The brief's vocabulary is open: "Merch Notes" is not a field the parser
  // knows, so a guard built from a list of labels hands it over as the coupon
  // exactly as the Dates line used to be handed over.
  const b='Sale Name: X Bump\nSale Type: Bump\nOffer: Extra 20% off select styles\nCode:\nMerch Notes: see the attached deck\nDates: 10/2 - 10/5\n';
  expect(readDraft(b).fields.code).toBe('');
  expect(readDraft(b).fields.dates).toBe('10/2 - 10/5');
 });
 it('reads a whitespace-only inline field as empty, not as whitespace',()=>{
  // A code of spaces reaches the affiliate link as "with code  ." if it counts
  // as supplied, which is the case the authored with-code variant guards.
  expect(readDraft('Sale Name: X Bump\nSale Type: Bump\nOffer: Extra 20% off select styles\nCode:   \t \nDates: 10/2 - 10/5\n').fields.code).toBe('');
 });
 it('reads an inline label whatever its case',()=>{
  expect(readDraft('sale name: CHILLY20 Bump\nsale type: Bump\noffer: Extra 20% off select styles\ncode: save20\ndates: 10/2 - 10/5\n').fields.code).toBe('save20');
 });
});

// The form a brief pasted out of a doc actually arrives in: the colon stays on
// the label and the value sits on the line beneath, bolded or not. The
// normaliser above strips the ** precisely so this shape reaches the parser, so
// reading a colon as proof that the value is inline empties every field in it.
describe('a label whose value sits on the next line still parses',()=>{
 const lines=(l:(s:string)=>string)=>[l('Sale Type'),'Bump','',l('Sale Name'),'CHILLY20 Bump','',l('Offer'),'Extra 20% off select styles','',l('Code'),'CHILLY20','',l('Dates'),'10/2 - 10/5',''].join('\n');
 for(const [shape,l] of [['plain',(s:string)=>s+':'],['bold',(s:string)=>'**'+s+':**']] as const)
  it('reads every field from the '+shape+' label-colon form',()=>{
   const f=readDraft(lines(l)).fields;
   expect(f.name).toBe('CHILLY20 Bump');
   expect(f.offer).toBe('20%');
   expect(f.code).toBe('CHILLY20');
   expect(f.dates).toBe('10/2 - 10/5');
   // A brief with every field filled must build, whichever shape it was typed in.
   expect(()=>planCampaign(readDraft(lines(l)))).not.toThrow();
  });
});

// The same offer, written the way a merchant writes it rather than the way the
// Offer field was first parsed. No Sale Type line, so nothing but the phrasing
// identifies it.
describe('an offer phrased without the spend-first wording still builds',()=>{
 const unlabelled=(offer:string)=>`Sale Name: Autumn Bonus
Offer: ${offer}
Code: SAVE25
Dates: 10/2 - 10/5
Site Assets: HP Hero
`;
 it('reads "Save $25 when you spend $100" as a Spend & Save',()=>{
  const b=unlabelled('Save $25 when you spend $100'),s=campaignSupport(b);
  expect(s.campaignType).toBe('spend-save');
  expect(s.placeholderOffer!.shows).toBe('SPEND $100 SAVE $25');
  expect(readDraft(b).fields.offer).toBe('SPEND $100 SAVE $25');
  expect(()=>planCampaign(readDraft(b))).not.toThrow();
 });
 it('reads "Save $50 on orders over $200" as a dollar-off bump with a minimum',()=>{
  const b=unlabelled('Save $50 on orders over $200'),s=campaignSupport(b);
  expect(s.campaignType).toBe('bump');
  expect(s.placeholderOffer!.shows).toBe('$50 OFF $200+');
  expect(()=>planCampaign(readDraft(b))).not.toThrow();
 });
});
