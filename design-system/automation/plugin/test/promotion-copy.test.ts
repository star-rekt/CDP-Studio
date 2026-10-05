import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft,planCampaign,type Plan} from '../src/campaign/planner';
import {promotionCopy} from '../src/campaign/support';

// One brief shape, four promotion types. Nothing here names a top banner, a
// headline or a CTA, so every string under test is the generated template copy
// rather than the author's own words.
const brief=(saleType:string,saleName:string,offer:string)=>`Sale Type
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
const plan=(b:string)=>planCampaign(readDraft(b));
const line=(p:Plan,channel:string)=>p.handoff.find(h=>h.label.startsWith(channel))!.text;
const subject=(p:Plan)=>p.handoff.find(h=>/Subject/.test(h.label))!.text;
const modules=(p:Plan)=>p.assets.filter(a=>a.viewport==='Desktop').flatMap(a=>a.modules);
const heading=(p:Plan,kind:string)=>modules(p).find(m=>m.kind===kind)!.heading;
const everyString=(p:Plan)=>[...modules(p).flatMap(m=>[m.banner,m.heading]),...p.handoff.map(h=>h.text),p.fields.cta];

const bump=plan(brief('Bump (extra % off)','CHILLY20 Bump','Extra 20% off select styles'));
const named=plan(brief('Memorial Day Sale','Memorial Day Sale','Extra 25% off select styles'));
const spendSave=plan(brief('Spend & Save','Spend More Save More','Spend $100, Save $25'));
const flash=plan(brief('Flash Sale','Winter in July','Extra 40% off select styles'));

// The regression guard. Bump wording was already approved, so moving the
// phrasing into promotion-copy.json must not change one byte of it. Each
// assertion restates the formula the planner used to hold as a literal.
describe('bump copy is unchanged by moving the phrasing into data',()=>{
 const f=bump.fields,q=f.qualifier.toLowerCase();
 it('still leads every banner and heading with the offer',()=>{
  for(const m of modules(bump))expect(m.banner).toBe(`Extra ${f.offer} Off Sale Prices`);
  expect(heading(bump,'categories')).toBe('Gear Up for Your Next Adventure');
  expect(heading(bump,'brands')).toBe(`Extra ${f.offer} Off Top Brands`);
  expect(heading(bump,'products')).toBe(`Extra ${f.offer} Off Your Top Picks`);
  // A hero now heads itself from heroHeading rather than borrowing
  // productsHeading. This is the one bump string the hero-slot fix moves, and
  // it moves to the wording the placeholder hero already used.
  expect(heading(bump,'hero')).toBe(`Extra ${f.offer} Off`);
 });
 it('still writes the same affiliate, paid social and operations copy',()=>{
  expect(line(bump,'Affiliate')).toBe(`Extra ${f.offer} off ${q} with code ${f.code}. ${f.dates}.`);
  expect(line(bump,'Paid Social')).toBe(`Extra ${f.offer} off ${q}. Use ${f.code}. ${f.dates}. ${f.cta}.`);
  // The brief's own cart detail is still appended beneath the block.
  expect(line(bump,'Operations')).toBe(`Coupon: ${f.code}\nOffer: Extra ${f.offer} off ${q}\nDates: ${f.dates}\nCoupon required - SAVE20 at cart`);
 });
 // The whole bump surface in one table rather than slot by slot, so a string
 // the assertions above happen not to reach cannot drift either. The hero
 // heading is the ONE byte that moved in this change -- it was
 // 'Extra 20% Off Your Top Picks' while the hero borrowed productsHeading --
 // and it is pinned here so the deviation is visible rather than implied.
 it('writes exactly these strings and no others, module by module',()=>{
  expect(modules(bump).map(m=>[m.kind,m.banner,m.heading,m.support,m.cta])).toEqual([
   ['hero','Extra 20% Off Sale Prices','Extra 20% Off','More adventure starts here. Find your next favorite gear.','Shop Extra 20% Off'],
   ['categories','Extra 20% Off Sale Prices','Gear Up for Your Next Adventure','More adventure starts here. Find your next favorite gear.','Shop Extra 20% Off'],
   ['brands','Extra 20% Off Sale Prices','Extra 20% Off Top Brands','More adventure starts here. Find your next favorite gear.','Shop Extra 20% Off'],
   ['products','Extra 20% Off Sale Prices','Extra 20% Off Your Top Picks','More adventure starts here. Find your next favorite gear.','Shop Extra 20% Off'],
  ]);
  expect(bump.handoff.map(h=>[h.label,h.text])).toEqual([
   ['Affiliate / Text link','Extra 20% off select styles with code SAVE20. May 20 - May 27.'],
   ['Paid Social / Ad copy','Extra 20% off select styles. Use SAVE20. May 20 - May 27. Shop Extra 20% Off.'],
   ['Operations / Coupon/cart handoff','Coupon: SAVE20\nOffer: Extra 20% off select styles\nDates: May 20 - May 27\nCoupon required - SAVE20 at cart'],
   ['Email / Launch - May 20 / Subject + preheader (editable template copy)','Subject: Extra 20% Off\nPreheader: select styles. Use SAVE20. May 20 - May 27.'],
  ]);
 });
 it('still writes the same subject, preheader and CTA fallback',()=>{
  expect(subject(bump)).toBe(`Subject: Extra ${f.offer} Off\nPreheader: ${f.qualifier}. Use ${f.code}. ${f.dates}.`);
  expect(readDraft('Sale Type: Bump\nSale Name: CHILLY20 Bump\nOffer: Extra 20% off select styles\nCode: SAVE20\nDates: 10/2 - 10/5\n').fields.cta).toBe('Shop Extra 20% Off');
 });
});

// The defect: every type was written as a bump, so a Memorial Day Sale shouted
// "Extra 25% Off" and a Spend & Save shouted "Extra SPEND $100 SAVE $25 Off".
describe('a named sale leads with its name and never says Extra',()=>{
 it('names the sale in the banner, the headings and the channel copy',()=>{
  expect(named.fields.name).toBe('Memorial Day Sale');
  for(const m of modules(named))expect(m.banner).toBe('Memorial Day Sale — 25% Off');
  expect(heading(named,'brands')).toBe('Memorial Day Sale: Top Brands');
  expect(heading(named,'products')).toBe('Memorial Day Sale: Your Top Picks');
  expect(heading(named,'categories')).toBe('Shop the Memorial Day Sale');
  expect(line(named,'Affiliate')).toBe('Memorial Day Sale: 25% off select styles with code SAVE20. May 20 - May 27.');
  expect(subject(named)).toBe('Subject: Memorial Day Sale — 25% Off\nPreheader: select styles. Use SAVE20. May 20 - May 27.');
 });
 it('says Extra nowhere in its generated copy',()=>{
  for(const text of everyString(named))expect(text,text).not.toMatch(/\bExtra\b/);
 });
 it('still lists the coupon in the operations block, which is a channel reference',()=>{
  expect(line(named,'Operations')).toContain('Coupon: SAVE20');
 });
 // expectsCode false describes the artwork lockup, not the cart. A code the
 // brief supplied has to survive into the places it is actually typed in,
 // or the discount cannot be redeemed from the ad or the affiliate link.
 it('names the supplied code wherever the shopper redeems it',()=>{
  for(const p of [named,flash])for(const text of [line(p,'Affiliate'),line(p,'Paid Social'),subject(p)])expect(text,text).toContain('SAVE20');
 });
 // The fallback name was bump-shaped, so a brief with no Sale Name line called
 // its own Memorial Day Sale a bump in every headline, subject line and CTA.
 it('falls back to the Sale Type, not to a bump, when no Sale Name is given',()=>{
  const noName=plan(brief('Memorial Day Sale','','Extra 25% off select styles'));
  expect(noName.fields.name).toBe('Memorial Day Sale');
  for(const text of everyString(noName))expect(text,text).not.toMatch(/\bBump\b/);
 });
});

describe('a spend & save carries the offer string exactly as given',()=>{
 it('never wraps the amounts in Extra ... Off',()=>{
  expect(spendSave.fields.offer).toBe('SPEND $100 SAVE $25');
  for(const text of everyString(spendSave))expect(text,text).not.toMatch(/\bExtra\b|SAVE \$25 Off/);
 });
 it('shows the amounts verbatim, so the placeholder stays recognisable',()=>{
  for(const m of modules(spendSave))expect(m.banner).toBe('SPEND $100 SAVE $25');
  expect(subject(spendSave)).toBe('Subject: SPEND $100 SAVE $25\nPreheader: Select styles. Use SAVE20. May 20 - May 27.');
  expect(line(spendSave,'Paid Social')).toBe('SPEND $100 SAVE $25 on select styles. Use SAVE20. May 20 - May 27. Shop SPEND $100 SAVE $25.');
 });
});

describe('a flash sale leads with the offer but names the sale and its window',()=>{
 it('puts the offer first and the sale name behind it',()=>{
  for(const m of modules(flash))expect(m.banner).toBe('40% Off — Winter in July');
  expect(subject(flash)).toBe('Subject: 40% Off — Winter in July\nPreheader: select styles. Use SAVE20. May 20 - May 27 only.');
 });
 it('carries the urgency the type is sold on',()=>{
  expect(line(flash,'Paid Social')).toMatch(/only\./);
  expect(heading(flash,'brands')).toBe('40% Off Top Brands — Ends Soon');
  expect(heading(flash,'categories')).toBe('Shop Fast: Winter in July');
 });
});

// A type with no entry must degrade to the approved bump wording rather than
// render an empty headline -- the standing rule is placeholder, never crash.
describe('an unlisted type falls back rather than failing',()=>{
 const vals={offer:'20%',saleName:'Thing',code:'C',dates:'D',qualifier:'Select Styles',qualifierLower:'select styles',cta:'Shop Now'};
 it('borrows the bump template',()=>{
  expect(promotionCopy('bogus' as never,'emailTopBanner',vals)).toBe('Extra 20% Off Sale Prices');
  expect(promotionCopy(undefined,'emailSubject',vals)).toBe('Extra 20% Off');
 });
 it('leaves an unsupplied placeholder visible instead of writing undefined',()=>{
  expect(promotionCopy('named-sale','heroBanner',{})).toBe('{saleName}');
 });
});

describe('the phrasing is authored data, not planner literals',()=>{
 const planner=readFileSync(new URL('../src/campaign/planner.ts',import.meta.url),'utf8');
 const copy=JSON.parse(readFileSync(new URL('../src/campaign/promotion-copy.json',import.meta.url),'utf8'));
 it('the planner holds no promotion phrasing of its own',()=>{
  expect(planner).not.toMatch(/Extra \$\{/);
  expect(planner).not.toMatch(/Off Top Brands|Off Your Top Picks|Off Sale Prices|Gear Up for Your Next Adventure/);
 });
 it('every type states why its wording is what it is, and fills every slot',()=>{
  // Required: whatever the fallback type fills, so no type can render empty.
  // Allowed: the authored slot list, which also covers the slots and the
  // with-code variants only some promotions need.
  const required=Object.keys(copy.types[copy.fallbackType].templates),declared=Object.keys(copy.slots);
  for(const [name,entry] of Object.entries<any>(copy.types)){
   expect(entry.why,name).toMatch(/\w/);
   for(const slot of required)expect(Object.keys(entry.templates),name).toContain(slot);
   for(const slot of [...Object.keys(entry.templates),...Object.keys(entry.templatesWithCode??{})])expect(declared,name+'/'+slot).toContain(slot);
  }
 });
 it('covers every campaignType campaignSupport can report',()=>{
  const support=readFileSync(new URL('../src/campaign/support.ts',import.meta.url),'utf8');
  const declared=support.match(/export type CampaignKind = (.+);/)![1].split('|').map(s=>s.trim().replace(/'/g,''));
  expect(Object.keys(copy.types).sort()).toEqual(declared.sort());
 });
});
