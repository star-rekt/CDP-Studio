import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {explorationSet,explorationRegions,categoryRows} from '../src/campaign/exploration';
import {readDraft,planCampaign} from '../src/campaign/planner';
import {nextFinishedSeed} from '../src/campaign/finished-layout';
import {part} from '../src/library/parts';
const overlap=(a:any,b:any)=>a.x<b.x+b.width-.01&&b.x<a.x+a.width-.01&&a.y<b.y+b.height-.01&&b.y<a.y+a.height-.01;
describe('production exploration selection',()=>{
 it('replays and reaches all three recombination families through Shuffle',()=>{
  const middle=new Set(),high=new Set();let seed='109343324';
  for(let i=0;i<60;i++){const a=explorationSet(seed),next=nextFinishedSeed(seed),b=explorationSet(next);expect(a).toEqual(explorationSet(seed));expect(a.map(x=>x.level)).toEqual([1,2,3]);expect(a[0].mirror).not.toBe(b[0].mirror);expect(a[1].recipe).not.toBe(b[1].recipe);expect(a[2].recipe).not.toBe(b[2].recipe);middle.add(a[1].recipe);high.add(a[2].recipe);seed=next;}
  expect(middle.size).toBe(3);expect(high.size).toBe(3);
 });
 it('selects registered graphics and never allows a black campaign surface',()=>{
  for(let i=0;i<100;i++)for(const s of explorationSet(String(i))){expect(s.surface).not.toBe('ink');for(const f of [s.paper,s.line,s.circle])expect(()=>part('SC/v1/'+f,{Color:'Ink'})).not.toThrow();expect(s.foreground).toBe(s.surface==='blue'?'cream':'ink');}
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
