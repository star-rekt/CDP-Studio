import {it,expect} from 'vitest';
import {variablesFor,deviceKind,archetypeOf} from '../src/campaign/variables';
import dissections from '../src/campaign/dissections.json';
import {regionsFromReference} from '../src/campaign/exploration';
import {assetTypeForSize} from '../src/campaign/dissection';
import {rank,variantsOf,corpusClusters,frozenVariables} from '../src/campaign/nearest';
import type {BriefTarget} from '../src/campaign/nearest';
import devices from '../src/campaign/signature-devices.json';
import axes from '../src/campaign/variable-axes.json';

const T=(t:string,o:Partial<BriefTarget>={}):BriefTarget=>
 ({campaignType:t,leadsWith:'offer',expectsCode:true,percentageOffer:true,phases:3,...o});
const FLASH='QKGwnY2Wywxvv5viQZcN7n';

it('expresses a reference as ratios that survive a change of frame size',()=>{
 const big=variablesFor(FLASH,1440,920)!, small=variablesFor(FLASH,1080,1080)!;
 // Fractions of the frame, so the copy block is the same proportion either way.
 for(const k of ['copyX','copyY','copyW','copyH','capHeight'] as const)
  expect(typeof big[k]).toBe('number');
 expect(big.capHeight).toBeGreaterThan(0);
 expect(big.capHeight).toBeLessThan(1);
 // Different asset of the same campaign, so the social value may differ -- what
 // must hold is that both are fractions, not pixels.
 expect(small.capHeight).toBeLessThan(1);
});

it('names the signature device from its description, and never guesses one',()=>{
 expect(deviceKind('a stepped notch cut into the leading edge').kind).toBe('stepped-notch');
 expect(deviceKind('an accent band spanning the frame').kind).toBe('accent-band');
 expect(deviceKind('paired gold marks flanking the offer').kind).toBe('paired-marks');
 expect(deviceKind('a full-width brand-logo strip along the foot').kind).toBe('logo-strip');
 // A description matching nothing yields 'none' -- it must NOT fall through to
 // the one device the renderer happens to implement.
 expect(deviceKind('something nobody has authored a pattern for').kind).toBe('none');
 expect(deviceKind(null).kind).toBe('none');
 expect((devices as {fallback:string}).fallback).toBe('none');
});

it('resolves the corpus to more than one device, which is the whole point',()=>{
 const kinds=new Set(rank(T('bump'),1440,920).map(c=>c.vars.device));
 expect(kinds.size).toBeGreaterThan(3);
 // The notch must not be the answer for most of the corpus.
 const notch=rank(T('bump'),1440,920).filter(c=>c.vars.device==='stepped-notch');
 expect(notch.length).toBeLessThanOrEqual(2);
});

it('ranks a brief onto its own promotion family first, and explains why',()=>{
 const named=rank(T('named-sale',{leadsWith:'sale-name'}),1440,920);
 expect(named[0].campaignType).toBe('named-sale');
 expect(named[0].reasons.join(' ')).toMatch(/same promotion type/);
 // spend-save HAS a reference of its own now (SC26_0015), so it must win on
 // its own family rather than borrowing a bump's percentage lockup.
 const ss=rank(T('spend-save',{percentageOffer:false}),1440,920);
 expect(ss[0].campaignType).toBe('spend-save');
 expect(ss[0].reasons.join(' ')).toMatch(/same promotion type/);
 // The borrow path still has to work for a type nothing is dissected for.
 const cl=rank(T('clearance'),1440,920);
 expect(cl[0].campaignType).not.toBe('clearance');
});

it('penalises a code-plate device when the brief has no code',()=>{
 const withCode=rank(T('bump',{expectsCode:true}),1440,920);
 const without=rank(T('bump',{expectsCode:false}),1440,920);
 const plate=(r:typeof withCode)=>r.find(c=>c.vars.device==='torn-plate')!;
 expect(plate(withCode).score).toBeGreaterThan(plate(without).score);
});

it('variant 0 is the reference unmoved, so the grounded truth is on the page',()=>{
 const base=variablesFor(FLASH,1440,920)!;
 const vs=variantsOf(base,3,1440,920);
 expect(vs[0].moved).toHaveLength(0);
 expect(vs[0].vars.capHeight).toBe(base.capHeight);
});

it('every later variant differs on at least two axes',()=>{
 const base=variablesFor(FLASH,1440,920)!;
 for(const v of variantsOf(base,3,1440,920).slice(1))
  expect(v.moved.length).toBeGreaterThanOrEqual(2);
});

it('never moves a frozen variable',()=>{
 const base=variablesFor(FLASH,1440,920)!;
 for(const v of variantsOf(base,4,1440,920)){
  expect(v.vars.device).toBe(base.device);
  expect(v.vars.accentHue).toBe(base.accentHue);
  expect(v.vars.assetType).toBe(base.assetType);
  expect(v.vars.campaignType).toBe(base.campaignType);
  expect(v.moved.some(m=>frozenVariables.includes(m))).toBe(false);
 }
});

it('clamps a moved variable to what the corpus has actually shipped',()=>{
 const base=variablesFor(FLASH,1440,920)!;
 const caps=corpusClusters('capHeight',1440,920);
 const lo=Math.min(...caps),hi=Math.max(...caps);
 for(const v of variantsOf(base,6,1440,920)){
  expect(v.vars.capHeight).toBeGreaterThanOrEqual(lo-1e-9);
  expect(v.vars.capHeight).toBeLessThanOrEqual(hi+1e-9);
 }
});

it('keeps the axes in data, with a reason on each',()=>{
 const a=axes as {axes:{variable:string;why:string}[];frozen:{variable:string;why:string}[]};
 expect(a.axes.length).toBeGreaterThan(0);
 for(const x of [...a.axes,...a.frozen]) expect(typeof x.why).toBe('string');
});

it('names the three sizes measured in real campaign files',()=>{
 // Each of these was measured in a shipped board and had no asset type, so a
 // brief requesting a Text Banner or a category tile could not be grounded.
 expect(assetTypeForSize(1418,80)).toBe('text-banner');     // SC26_0004 1:489
 expect(assetTypeForSize(1378,78)).toBe('text-banner');     // SC26_0021 1:464
 expect(assetTypeForSize(399,74)).toBe('text-banner-mobile'); // SC26_0004 1:472
 expect(assetTypeForSize(1080,1440)).toBe('category-steal');  // SC26_0020 1:98
 // And they must not collide with what was already nameable.
 expect(assetTypeForSize(1414,164)).toBe('gt');
 expect(assetTypeForSize(1414,239)).toBe('cb');
 expect(assetTypeForSize(1080,1350)).toBe('paid-social-4x5');
 expect(assetTypeForSize(1418,906)).toBe('hero-desktop');
});

it('carries four spend-save references and the first email bodies',()=>{
 const t:BriefTarget={campaignType:'spend-save',leadsWith:'offer',expectsCode:true,percentageOffer:false,phases:1};
 const ss=rank(t,1440,920).filter(c=>c.campaignType==='spend-save');
 expect(ss.length).toBeGreaterThanOrEqual(4);
 // Four independently measured cap heights, not one value repeated.
 expect(new Set(ss.map(c=>c.vars.capHeight)).size).toBeGreaterThanOrEqual(2);
 // Every one carries an accent now that it falls back to the type colour.
 for(const c of ss) expect(c.vars.accentHue).toBeTruthy();
});

it('every email-hero in the corpus actually carries imagery',()=>{
 // 27 of 77 email-hero assets were BodyCopyFrame / SL-PH subject-line blocks on
 // a white ground, because the dissection classifier checked SIZE before NAME
 // and 1200x577 matched the email-hero band first. findAsset takes the first
 // email-hero per campaign, so an email request grounded on a white box and the
 // generated email had no images.
 const all=dissections as unknown as Array<{campaign:string;assets:Array<Record<string,unknown>>}>;
 const bad:string[]=[];
 for(const c of all) for(const a of c.assets){
  if(a.type!=='email-hero')continue;
  const ground=(a.ground??{}) as {role?:string};
  const els=(a.elements??[]) as Array<{role?:string}>;
  const imagery=ground.role==='photo-bleed'||els.some(e=>String(e.role??'').startsWith('photo'));
  if(!imagery)bad.push(`${c.campaign} / ${String(a.name)} ${JSON.stringify(a.size)}`);
 }
 expect(bad).toEqual([]);
});

it('derives the archetype from the reference, not from a seeded cycle',()=>{
 const flash=variablesFor('QKGwnY2Wywxvv5viQZcN7n',1440,920)!;
 // SC26_0021's hero is ONE full-bleed photograph. All three variants must share
 // its archetype; building variant 2 as a collage and variant 3 as a band is
 // what made a flash-sale reference read as generic.
 expect(flash.bleed).toBe(true);
 expect(flash.photoCount).toBeLessThan(3);
 expect(archetypeOf(flash)).toBe('full-bleed-subject-opposite');
 for(const v of variantsOf(flash,3,1440,920)) expect(archetypeOf(v.vars)).toBe(archetypeOf(flash));
});

it('places the copy from the reference, so moved variables show on the board',()=>{
 const base=variablesFor('QKGwnY2Wywxvv5viQZcN7n',1080,1080)!;
 const vs=variantsOf(base,3,1080,1080);
 const boxes=vs.map(v=>regionsFromReference(v.vars,1080,1080).copy);
 // Variant 0 must reproduce the reference's own measured copy rect exactly.
 expect(boxes[0].x).toBeCloseTo(base.copyX*1080,3);
 expect(boxes[0].width).toBeCloseTo(base.copyW*1080,3);
 // And the later variants must actually SIT SOMEWHERE ELSE. Paid social
 // variants 2 and 3 were identical because the copy came from a region table
 // keyed on the archetype, which is constant per reference by design.
 expect(new Set(boxes.map(b=>Math.round(b.x))).size).toBeGreaterThanOrEqual(2);
 expect(new Set(boxes.map(b=>Math.round(b.width))).size).toBeGreaterThanOrEqual(2);
});

it('carries the reference photo rects, not just a count',()=>{
 const v=variablesFor('6Bw7kac1iMSRaZLlNnPCeZ',1440,920)!;
 expect(Array.isArray(v.photoRects)).toBe(true);
 // A count alone cannot place anything; every rect is four fractions.
 for(const r of v.photoRects) expect(r).toHaveLength(4);
});
