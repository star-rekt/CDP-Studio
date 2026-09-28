import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {explorationSet,explorationRegions,categoryRows} from '../src/campaign/exploration';
import {guide} from '../src/campaign/guide';
import {readDraft,planCampaign} from '../src/campaign/planner';
import {nextFinishedSeed} from '../src/campaign/finished-layout';
import {part,catalog} from '../src/library/parts';
/** Minimal valid props for a family, read from the catalogue, so these assertions
 *  survive families migrating off colour variants onto Tone modes. */
const validProps=(family:string)=>Object.fromEntries(Object.entries(catalog[family].props)
 .filter(([,d])=>d.type==='VARIANT').map(([k,d])=>[k,d.values![0]]));
const overlap=(a:any,b:any)=>a.x<b.x+b.width-.01&&b.x<a.x+a.width-.01&&a.y<b.y+b.height-.01&&b.y<a.y+a.height-.01;
describe('production exploration selection',()=>{
 it('replays exactly and explores a large space through Shuffle',()=>{
  // The previous engine asserted the recipe must change on every adjacent seed, which is
  // what forced it into a six-state cycle. Weighted sampling may legitimately repeat; what
  // matters is that the reachable space is large and that a seed always replays.
  let seed='109343324';const states=[new Set<string>(),new Set<string>(),new Set<string>()];
  for(let i=0;i<200;i++){
   const a=explorationSet(seed);
   expect(a).toEqual(explorationSet(seed));
   expect(a.map(x=>x.level)).toEqual([1,2,3]);
   a.forEach((spec,lvl)=>states[lvl].add(JSON.stringify(spec.choice)));
   seed=nextFinishedSeed(seed);
  }
  expect(states[1].size,'level 2 distinct choices').toBeGreaterThan(100);
  expect(states[2].size,'level 3 distinct choices').toBeGreaterThan(150);
 });

 it('moves each level independently rather than in lockstep',()=>{
  let seed='42',together=0;
  for(let i=0;i<200;i++){
   const a=explorationSet(seed);
   if(a[1].choice['image.treatment']===a[2].choice['image.treatment'])together++;
   seed=nextFinishedSeed(seed);
  }
  // perfectly correlated levels were the old bug; identical by chance is expected sometimes
  expect(together).toBeGreaterThan(5);
  expect(together).toBeLessThan(120);
 });

 it('honours the guide: a value with zero weight never appears',()=>{
  let seed='7';
  for(let i=0;i<150;i++){
   for(const spec of explorationSet(seed)){
    const weights=guide.degrees[spec.degree].weights;
    for(const [axis,value] of Object.entries(spec.choice))
     expect(weights[axis][value],`${spec.degree} ${axis}=${value}`).toBeGreaterThan(0);
   }
   seed=nextFinishedSeed(seed);
  }
 });

 it('only level 3 treats the invariants as advisory',()=>{
  const [l1,l2,l3]=explorationSet('99');
  expect(l1.enforcement).toBe('hard');
  expect(l2.enforcement).toBe('hard');
  expect(l3.enforcement).toBe('advisory');
 });
 it('selects registered graphics and never allows a black campaign surface',()=>{
  for(let i=0;i<100;i++)for(const s of explorationSet(String(i))){expect(s.surface).not.toBe('ink');for(const f of [s.paper,s.line,s.circle])expect(()=>part('SC/v1/'+f,validProps('SC/v1/'+f)),f).not.toThrow();expect(s.foreground).toBe(s.surface==='blue'?'cream':'ink');}
 });
 it('keeps text regions separate from photographs at all campaign hero proportions',()=>{
  for(let i=0;i<60;i++)for(const s of explorationSet(String(i)).slice(1))for(const [w,h]of [[1440,920],[375,680],[1200,960],[1200,826],[375,440],[1080,1080],[1080,1350],[1080,1920]]){
   const r=explorationRegions(s,w,h);for(const b of [r.copy,...r.photos]){expect(b.x).toBeGreaterThanOrEqual(-.01);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(w+.01);expect(b.y+b.height).toBeLessThanOrEqual(h+.01);}
   for(const p of r.photos)expect(overlap(r.copy,p)).toBe(false);
  }
 });
 it('preserves every category including odd item counts on mobile',()=>{
  for(let n=1;n<20;n++)for(const s of explorationSet('123'))for(const w of [375,1200]){const rows=categoryRows(s,n,w);expect(rows.reduce((a,b)=>a+b,0)).toBe(n);expect(rows.every(x=>x>=1&&x<=(w<600?2:3))).toBe(true);if(s.level===3)expect(rows[0]).toBe(1);}
 });
 it.each(['chilly20-brief.md','autumn20-brief.txt','campfire20-brief.md'])('changes selection without changing the brief coverage or copy: %s',file=>{
  const d=readDraft(readFileSync('docs/fixtures/'+file,'utf8')),a=planCampaign(d);d.fields.styleSeed=nextFinishedSeed(a.styleSeed);const b=planCampaign(d);
  expect(a.exploration).not.toEqual(b.exploration);expect(a.assets).toEqual(b.assets);expect(a.requirements).toEqual(b.requirements);expect(a.handoff).toEqual(b.handoff);expect(a.fields.copy).toEqual(b.fields.copy);expect(a.blockingIssues).toEqual([]);
 });
});

describe('graphics carry no colour variant',()=>{
 // Colour is a SAC v1 · Tone mode, not a variant axis. Families migrated onto tone modes must
 // never regain a Color/Tone axis -- that is what produced 117 redundant variants.
 it('keeps every graphic family free of a colour axis',()=>{
  const graphics=Object.keys(catalog).filter(k=>k.startsWith('SC/v1/Graphic/'));
  expect(graphics.length).toBeGreaterThanOrEqual(25);
  for(const family of graphics){
   const props=Object.keys(catalog[family].props);
   expect(props,family).not.toContain('Color');
   expect(props,family).not.toContain('Tone');
  }
 });
 it('never passes a colour prop to a graphic from production code',()=>{
  // Colour now travels as a Tone mode; a Color prop would throw at part() validation.
  const graphics=Object.keys(catalog).filter(k=>k.startsWith('SC/v1/Graphic/'));
  for(const family of graphics)expect(()=>part(family,{Color:'Ink'} as never),family).toThrow();
 });
});
