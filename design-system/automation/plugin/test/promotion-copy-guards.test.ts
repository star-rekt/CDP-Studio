import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft,planCampaign,type Plan} from '../src/campaign/planner';
import {campaignSupport,promotionCopy,phaseSupportCopy,type CampaignKind} from '../src/campaign/support';
import COPY from '../src/campaign/promotion-copy.json';

// Independent guards over the move of the promotion phrasing into
// promotion-copy.json. These are written against the ways the move could be
// subtly wrong rather than against the wording a reviewer would read: a bump
// template edited by one character, a placeholder name typed as {salename}, a
// slot only one type declares, a code that never reaches the channels that
// redeem it, and the empty brief.

// The brief shape the parser actually turns into modules and channel lines.
// Nothing here names a top banner, a headline or a CTA, so every string under
// test is generated template copy rather than the author's own words.
const SECTIONS=`
Emails

E1 - Launch - May 20
Hero
Copy: Gear up for the season.
Category Tiles
Camp & Hike | Footwear
Brand Tiles
TNF | PAT
Product Recs
`;
// A send the brief named no sections for, which is what builds a placeholder hero.
const NO_SECTIONS=`
Emails

E1 - Launch - May 20
`;
const brief=(saleType:string,saleName:string,offer:string,tail=SECTIONS)=>`Sale Type
${saleType}

Offer
${offer}

Code
SAVE20

Dates
May 20 - May 27

Sale Name
${saleName}

Categories
Camp & Hike, Footwear

Site Assets
HP Hero
Launch

Affiliate Text Link
1 text link

Paid Social
1 set of ads + copy

Cart Logic
Coupon required - SAVE20 at cart
${tail}`;
const plan=(b:string)=>planCampaign(readDraft(b));
const modules=(p:Plan)=>p.assets.filter(a=>a.viewport==='Desktop').flatMap(a=>a.modules);
const line=(p:Plan,channel:string)=>p.handoff.find(h=>h.label.startsWith(channel))!.text;
const everyString=(p:Plan)=>[...modules(p).flatMap(m=>[m.banner,m.heading,m.support,m.cta]),...p.handoff.map(h=>h.text),p.fields.cta,p.fields.name];

// One brief per promotion type, differing only in the three lines that decide
// the type. Any copy difference between them is the fix doing its job.
const CASES=[
 {type:'bump' as CampaignKind,saleType:'Bump (extra % off)',saleName:'CHILLY20 Bump',offer:'Extra 20% off select styles'},
 {type:'named-sale' as CampaignKind,saleType:'Memorial Day Sale',saleName:'Memorial Day Sale',offer:'Extra 25% off select styles'},
 {type:'flash-sale' as CampaignKind,saleType:'Flash Sale',saleName:'Winter in July',offer:'Extra 40% off select styles'},
 {type:'spend-save' as CampaignKind,saleType:'Spend & Save',saleName:'Spend More Save More',offer:'Spend $100, Save $25'},
].map(c=>({...c,plan:plan(brief(c.saleType,c.saleName,c.offer))}));

// The slots a render asks for. nameFallback is excluded: it is the one slot the
// planner has its own fallback behind, so an empty answer there is correct.
const RENDER_SLOTS=(Object.keys(COPY.slots) as Array<keyof typeof COPY.slots>).filter(s=>s!=='nameFallback');

describe('the bump block is a byte-exact transcription, not a paraphrase',()=>{
 // The regression guard the task called critical, pinned at the data rather
 // than at the render: an edit to any bump string, or an extra bump slot that
 // starts overriding the planner's own fallback, fails here even if no
 // assertion over rendered copy happens to cover that slot.
 it('holds exactly the wording the planner used to interpolate',()=>{
  expect(COPY.types.bump.templates).toEqual({
   emailTopBanner:'Extra {offer} Off Sale Prices',
   heroBanner:'Extra {offer} Off',
   heroHeading:'Extra {offer} Off',
   categoryHeading:'Gear Up for Your Next Adventure',
   brandsHeading:'Extra {offer} Off Top Brands',
   brandsHeadingNoPercent:'Shop Top Brands',
   productsHeading:'Extra {offer} Off Your Top Picks',
   affiliate:'Extra {offer} off {qualifierLower} with code {code}. {dates}.',
   operations:'Coupon: {code}\nOffer: Extra {offer} off {qualifierLower}\nDates: {dates}',
   paidSocial:'Extra {offer} off {qualifierLower}. Use {code}. {dates}. {cta}.',
   emailSubject:'Extra {offer} Off',
   emailPreheader:'{qualifier}. Use {code}. {dates}.',
   ctaFallback:'Shop Extra {offer} Off',
  });
 });
 it('carries a decimal percentage through untouched',()=>{
  // The offer is substituted, not parsed, so a half-percent must not be
  // rounded or re-formatted anywhere on the way into the copy.
  const p=plan(brief('Bump (extra % off)','CHILLY20 Bump','Extra 12.5% off select styles'));
  expect(p.fields.offer).toBe('12.5%');
  expect(modules(p)[0].banner).toBe('Extra 12.5% Off Sale Prices');
  expect(line(p,'Affiliate')).toContain('Extra 12.5% off');
 });
});

describe('substitution leaves nothing half-rendered',()=>{
 it('leaks no template token into any generated string, for any type',()=>{
  // A placeholder misspelled in the JSON -- {salename}, {qualifierlower} --
  // renders as itself and every byte-exact assertion that happens not to
  // cover that slot stays green. This covers all of them at once.
  for(const c of CASES)for(const text of everyString(c.plan))
   expect(text,c.type+': '+text).not.toMatch(/\{\w+\}/);
 });
 it('writes no literal undefined or NaN into any generated string',()=>{
  for(const c of CASES)for(const text of everyString(c.plan))
   expect(text,c.type+': '+text).not.toMatch(/\bundefined\b|\bNaN\b/);
 });
 it('reproduces a dollar amount verbatim rather than as a replacement pattern',()=>{
  // Spend & Save puts "$100" in the substituted value. A substitution written
  // with a string replacement instead of a function would read $1, $& and $$
  // as back-references and silently mangle the offer.
  expect(promotionCopy('spend-save','heroBanner',{offer:'SPEND $100 SAVE $25'})).toBe('SPEND $100 SAVE $25');
  expect(promotionCopy('spend-save','heroBanner',{offer:'$&$1$$'})).toBe('$&$1$$');
 });
});

describe('a missing value degrades to a visible placeholder, never to nothing',()=>{
 it('resolves every render slot to visible copy with no values at all',()=>{
  for(const type of [...Object.keys(COPY.types),'not-a-type',undefined] as Array<CampaignKind|undefined>)
   for(const slot of RENDER_SLOTS){
    const v=promotionCopy(type,slot,{});
    expect(v,type+'/'+slot).toMatch(/\S/);
    expect(v,type+'/'+slot).not.toMatch(/undefined/);
   }
 });
 it('borrows only the slot a type is missing, not the whole fallback block',()=>{
  // spend-save declares no nameFallback, which must not drag its other copy
  // back to bump wording.
  expect(promotionCopy('spend-save','nameFallback',{saleType:'Spend & Save'})).toBe('');
  expect(promotionCopy('spend-save','brandsHeading',{offer:'SPEND $100 SAVE $25'})).toBe('SPEND $100 SAVE $25 on Top Brands');
  expect(promotionCopy('not-a-type' as CampaignKind,'brandsHeading',{offer:'20%'})).toBe('Extra 20% Off Top Brands');
 });
 it('builds a placeholder hero in the type’s own voice and reports it',()=>{
  const expected:Record<string,[string,string]>={
   'bump':['Extra 20% Off','Extra 20% Off'],
   'named-sale':['Memorial Day Sale','Memorial Day Sale — 25% Off'],
   'flash-sale':['40% Off','40% Off — Winter in July'],
   'spend-save':['SPEND $100 SAVE $25','SPEND $100 SAVE $25'],
  };
  for(const c of CASES){
   const p=plan(brief(c.saleType,c.saleName,c.offer,NO_SECTIONS));
   const hero=modules(p).find(m=>m.label==='Hero (placeholder)');
   expect(hero,c.type).toBeTruthy();
   expect([hero!.banner,hero!.heading],c.type).toEqual(expected[c.type]);
   // A brief that named no sections is reported, not refused.
   expect(p.issues.some(i=>/no sections named in the brief/i.test(i)),c.type).toBe(true);
   expect(p.blockingIssues,c.type).toEqual([]);
  }
 });
});

describe('the code reaches the channels that redeem it, by authored wording only',()=>{
 const vals=(code:string)=>({offer:'25%',saleName:'Memorial Day Sale',code,dates:'May 20 - May 27',qualifier:'Select styles',qualifierLower:'select styles',cta:'Shop Now'});
 it('selects the with-code variant only for a code with content in it',()=>{
  // A whitespace-only Code line is a brief that supplied none. Treating it as
  // a code writes "with code  ." into the affiliate link.
  expect(promotionCopy('named-sale','affiliate',vals('   '))).toBe('Memorial Day Sale: 25% off select styles. May 20 - May 27.');
  expect(promotionCopy('named-sale','affiliate',vals('MEMORIAL25'))).toBe('Memorial Day Sale: 25% off select styles with code MEMORIAL25. May 20 - May 27.');
 });
 it('keeps the two variants of a slot otherwise identical',()=>{
  // The with-code wording is a second authored string, so the two can drift
  // apart in more than the clause that names the code. They must not.
  for(const [type,entry] of Object.entries(COPY.types) as Array<[CampaignKind,{templatesWithCode?:Record<string,string>}]>)
   for(const [slot,withCode] of Object.entries(entry.templatesWithCode??{})){
    const base=promotionCopy(type,slot as keyof typeof COPY.slots,vals(''));
    const coded=withCode.replace(/\{(\w+)\}/g,(w,k:string)=>vals('MEMORIAL25')[k as 'offer']??w);
    // Removing just the clause that names the code must give the base string
    // back, byte for byte.
    expect(coded.replace(' with code MEMORIAL25','').replace(' Use MEMORIAL25.',''),type+'/'+slot).toBe(base);
   }
 });
 it('leaves the types whose base wording already names the code without a variant',()=>{
  // bump and spend-save say "with code {code}" in the base template, so a
  // templatesWithCode block appearing there would be dead data or a double.
  expect('templatesWithCode' in COPY.types.bump).toBe(false);
  expect('templatesWithCode' in COPY.types['spend-save']).toBe(false);
 });
});

describe('the copy follows the classification campaignSupport already reports',()=>{
 it('orders the banner by leadsWith rather than by type name',()=>{
  // The defect was that leadsWith was computed and then ignored. Read it from
  // the classifier so a new type cannot be added to the data with its lead
  // element contradicting how it was classified.
  for(const c of CASES){
   const {banner}=modules(c.plan)[0],{name,offer}=c.plan.fields;
   const leadsWith=campaignSupport(brief(c.saleType,c.saleName,c.offer)).leadsWith;
   if(leadsWith==='sale-name'){
    expect(banner.indexOf(name),c.type).toBe(0);
    if(banner.includes(offer))expect(banner.indexOf(name),c.type).toBeLessThan(banner.indexOf(offer));
   }else if(banner.includes(name))
    expect(banner.indexOf(offer),c.type).toBeLessThan(banner.indexOf(name));
  }
 });
 it('says Extra only where the offer sits on top of sale prices',()=>{
  // "Extra" claims a discount above an existing markdown. Only a bump is one.
  for(const c of CASES)for(const text of everyString(c.plan))
   if(c.type!=='bump')expect(text,c.type+': '+text).not.toMatch(/\bExtra\b/);
 });
 it('keeps the offer out of a heading marked no %, for every type',()=>{
  // The 'no %' brands slot exists because that placement may not show the
  // discount. Only the unit is reachable: see the reported follow-up on the
  // brief parser dropping any module label containing a literal %.
  for(const c of CASES){
   const v=promotionCopy(c.type,'brandsHeadingNoPercent',{offer:c.plan.fields.offer,saleName:c.plan.fields.name});
   expect(v,c.type).toMatch(/\S/);
   expect(v,c.type).not.toContain('%');
   expect(v,c.type).not.toContain(c.plan.fields.offer);
  }
 });
});

describe('the three defects these cases were written against, now fixed',()=>{
 // Each of these was an it.fails recording a verified defect. They are kept as
 // normal assertions so the behaviour cannot regress to what they described.

 // campaignSupport reports expectsCode false for a named sale, and a holiday
 // sale genuinely runs without a coupon. planCampaign refused it anyway, which
 // contradicted the standing rule that a missing field is a visible placeholder
 // or an omission, never a refusal. Where no code is expected it is not even a
 // note. The thrown message still names the type 'Bump' for the fields that ARE
 // required; see the reported follow-up on test/placeholder-offer.test.ts.
 it('builds a named sale that legitimately has no coupon code',()=>{
  const noCode=`Sale Type\nMemorial Day Sale\n\nOffer\n25% off select styles\n\nDates\nMay 20 - May 27\n\nSale Name\nMemorial Day Sale\n\nSite Assets\nHP Hero\nLaunch\n${SECTIONS}`;
  expect(campaignSupport(noCode).expectsCode).toBe(false);
  expect(()=>plan(noCode)).not.toThrow();
 });

 // An empty inline "Code:" line made section() return the line beneath it,
 // because the bare-label guard only recognises a label with nothing after the
 // colon. {code} was then substituted with a date, and the affiliate link told
 // the shopper to use the code "Dates: 10/2 - 10/5". A colon now declares the
 // value inline, so an empty field reads as empty whatever follows it.
 it('does not substitute the next brief line for an empty Code field',()=>{
  const blank='Sale Type: Bump\nSale Name: CHILLY20 Bump\nOffer: Extra 20% off select styles\nCode:\nDates: 10/2 - 10/5\nSite Assets: HP Hero\n';
  expect(readDraft(blank).fields.code).not.toMatch(/Dates|10\/2/);
 });

 // promotion-copy.json documents heroHeading as "the default headline for any
 // module whose own Headline the brief omitted", but the planner read it only
 // for the placeholder hero: a real hero fell back to productsHeading, so a
 // named sale's hero was headed "Memorial Day Sale: Your Top Picks" above no
 // product recs. The planner's fallback was the wrong one of the two.
 it('heads a hero from the hero slot, as the slot documentation states',()=>{
  const named=CASES.find(c=>c.type==='named-sale')!;
  const hero=modules(named.plan).find(m=>m.kind==='hero'&&m.label==='Hero')!;
  expect(hero.heading).toBe('Memorial Day Sale — 25% Off');
 });
});

// The refusal defect 1 removed was also the thing keeping this path unreachable:
// a named or flash sale with no coupon now builds, so every string that would
// have named a coupon has to read as a sentence without one. A Final-phase send
// is the one whose support copy interpolates the code.
describe('a promotion that expects no code leaves no hole where one would go',()=>{
 const FINAL=`
Emails

E1 - Final - May 27
Hero
Product Recs
`;
 const noCode=(saleType:string,saleName:string)=>`Sale Type\n${saleType}\n\nOffer\n25% off select styles\n\nDates\nMay 20 - May 27\n\nSale Name\n${saleName}\n\nSite Assets\nHP Hero\nLaunch\n\nAffiliate Text Link\n1 text link\n\nPaid Social\n1 set of ads + copy\n${FINAL}`;
 const BRIEFS=[['named-sale','Memorial Day Sale','Memorial Day Sale'],['flash-sale','Flash Sale','Winter in July']] as const;
 it('builds without a blocking issue and says nothing about a code it never expected',()=>{
  for(const [type,saleType,saleName] of BRIEFS){
   const p=plan(noCode(saleType,saleName));
   expect(p.blockingIssues,type).toEqual([]);
   expect(p.issues.filter(i=>/code|coupon/i.test(i)),type).toEqual([]);
  }
 });
 it('writes no doubled space and no clause left dangling without its code',()=>{
  // "Last call for extra savings. Use  before the offer ends." is the shape
  // this catches: the slot renders as nothing, the sentence loses its object,
  // and nothing in the report says the copy is incomplete.
  for(const [type,saleType,saleName] of BRIEFS)for(const text of everyString(plan(noCode(saleType,saleName)))){
   expect(text,type+': '+text).not.toMatch(/ {2}/);
   expect(text,type+': '+text).not.toMatch(/\b(?:Use|code)\s*(?:[.,]|$)/);
  }
 });
 it('still names a code the brief did supply, in the same Final-phase copy',()=>{
  // The guard above must not be satisfied by dropping the code everywhere.
  for(const [type,saleType,saleName] of BRIEFS){
   const p=plan(noCode(saleType,saleName).replace('Dates\n','Code\nMEMORIAL25\n\nDates\n'));
   expect(p.fields.code,type).toBe('MEMORIAL25');
   expect(everyString(p).some(t=>t.includes('MEMORIAL25')),type).toBe(true);
  }
 });
});

describe('the data file carries its reasoning in the house style',()=>{
 it('explains every placeholder it offers and uses no undeclared one',()=>{
  // safe-zones.json states what each value means and why. A placeholder with
  // no entry here is one a reader cannot resolve, and one used by no template
  // is stale documentation.
  const declared=new Set(Object.keys(COPY.placeholders));
  const used=new Set<string>();
  for(const entry of Object.values<any>(COPY.types))
   for(const t of [...Object.values<string>(entry.templates),...Object.values<string>(entry.templatesWithCode??{})])
    for(const m of t.matchAll(/\{(\w+)\}/g))used.add('{'+m[1]+'}');
  for(const p of used)expect(declared,p).toContain(p);
  for(const p of declared)expect([...used],p).toContain(p);
 });
 it('states a why for every type and declares no slot it cannot fill',()=>{
  const raw=JSON.parse(readFileSync(new URL('../src/campaign/promotion-copy.json',import.meta.url),'utf8'));
  for(const [name,entry] of Object.entries<any>(raw.types))expect(entry.why?.length,name).toBeGreaterThan(40);
  // Every slot the data declares must be filled by the fallback type or by a
  // type that needs it; a slot no type fills renders as an empty string.
  for(const slot of Object.keys(raw.slots))
   expect(Object.values<any>(raw.types).some(t=>t.templates[slot]!==undefined||t.templatesWithCode?.[slot]!==undefined),slot).toBe(true);
 });
});

// The closing-window support line was three literals in the planner, with the
// coupon concatenated into the Final one. It is authored data now, which is why
// the no-code sentence above reads whole. Pinned at the data, like the bump
// block: these three were approved bump output and must not move.
describe('the phase support line is a transcription too, not a paraphrase',()=>{
 it('holds exactly the wording the planner interpolated, for a brief with a code',()=>{
  expect(phaseSupportCopy('Final',{code:'CHILLY20'})).toBe('Last call for extra savings. Use CHILLY20 before the offer ends.');
  expect(phaseSupportCopy('Ends Tomorrow',{code:'CHILLY20'})).toBe('Your extra savings end tomorrow. Get set for what\u2019s next.');
  expect(phaseSupportCopy('Ends Today',{code:'CHILLY20'})).toBe('Your extra savings end today. Gear up before it\u2019s gone.');
  // The planner recognised these abbreviations; the phase vocabulary moved with it.
  expect(phaseSupportCopy('tdy',{code:'X1'})).toBe(phaseSupportCopy('Ends Today',{code:'X1'}));
  expect(phaseSupportCopy('tmr',{code:'X1'})).toBe(phaseSupportCopy('Ends Tomorrow',{code:'X1'}));
 });
 it('answers nothing for a phase that is not a closing window',()=>{
  // The planner guarded the literal with a phase test. Returning bump wording
  // here would put "Last call" under a Launch send.
  for(const phase of ['Launch','Refresh','E1 - Launch - May 20',''])
   expect(phaseSupportCopy(phase,{code:'CHILLY20'}),phase).toBe('');
 });
 it('drops the clause that names the code, not the sentence around it',()=>{
  // Removing just that clause from the with-code form must give the no-code
  // form back, the same relation templatesWithCode is held to above.
  expect(phaseSupportCopy('Final',{code:''})).toBe(
   phaseSupportCopy('Final',{code:'CHILLY20'}).replace(' Use CHILLY20','').replace('savings.','savings'));
  expect(phaseSupportCopy('Final',{code:'   '})).toBe(phaseSupportCopy('Final',{code:''}));
 });
});
