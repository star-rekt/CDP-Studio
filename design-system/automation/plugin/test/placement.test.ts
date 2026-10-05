import {it,expect} from 'vitest';
import {checkPlacement,density,safeBox,centreCropBox,formatFor,luminance,type PlacedMark} from '../src/campaign/placement';
import zones from '../src/campaign/safe-zones.json';

const mark=(o:Partial<PlacedMark>&{id:string}):PlacedMark=>
 ({role:o.id,kind:'text',z:1,box:{x:0,y:0,width:100,height:40},...o});

it('derives the safe rectangle from data, not from literals',()=>{
 const story=safeBox(1080,1920)!;
 const r=(zones.formats as {size:number[];reserve:{top:number;bottom:number;left:number;right:number}}[])
  .find(f=>f.size[0]===1080&&f.size[1]===1920)!.reserve;
 expect(story.x).toBeCloseTo(1080*r.left);
 expect(story.y).toBeCloseTo(1920*r.top);
 expect(story.height).toBeCloseTo(1920*(1-r.top-r.bottom));
 // A size with no entry has no reserve, rather than a guessed one.
 expect(safeBox(1440,920)).toBeNull();
 expect(formatFor(1080,1918)?.name).toBe('Story / Reel');
});

it('flags copy that platform chrome would cover on a story',()=>{
 const v=checkPlacement({width:1080,height:1920,marks:[
  mark({id:'offer',box:{x:100,y:40,width:600,height:200}}),       // in the top reserve
  mark({id:'cta',box:{x:100,y:900,width:600,height:120}}),        // safe
 ]});
 expect(v.filter(x=>x.rule==='safe-zone').map(x=>x.mark)).toEqual(['offer']);
 expect(v.find(x=>x.rule==='safe-zone')!.severity).toBe('hard');
});

it('exempts photography from the safe zone but not graphics',()=>{
 const v=checkPlacement({width:1080,height:1920,marks:[
  mark({id:'photo',kind:'image',box:{x:0,y:0,width:1080,height:1920}}),
  mark({id:'badge',kind:'graphic',box:{x:20,y:20,width:200,height:200}}),
 ]});
 expect(v.map(x=>x.mark)).toEqual(['badge']);
});

it('applies the centre-crop rule only where the format declares one',()=>{
 expect(centreCropBox(1080,1350)).not.toBeNull();
 expect(centreCropBox(1080,1920)).toBeNull();
 const v=checkPlacement({width:1080,height:1350,marks:[
  mark({id:'coupon',box:{x:100,y:1200,width:400,height:80}}),  // inside margin, outside square
 ]});
 expect(v.some(x=>x.rule==='safe-zone'&&/centre-crop|central/.test(x.message))).toBe(true);
});

it('flags imagery painted over copy, and only when it is above it',()=>{
 const copy=mark({id:'offer',z:5,box:{x:0,y:0,width:400,height:100}});
 const over=mark({id:'photo',kind:'image',z:9,box:{x:0,y:0,width:400,height:100}});
 const under={...over,id:'photo-under',z:1};
 expect(checkPlacement({width:1440,height:920,marks:[copy,over]})
  .filter(x=>x.rule==='occlusion')).toHaveLength(1);
 // The same photograph below the type is the normal case and must stay silent.
 expect(checkPlacement({width:1440,height:920,marks:[copy,under]})
  .filter(x=>x.rule==='occlusion')).toHaveLength(0);
});

it('flags two pieces of copy in the same place',()=>{
 const v=checkPlacement({width:1440,height:920,marks:[
  mark({id:'offer',z:2,box:{x:0,y:0,width:400,height:100}}),
  mark({id:'urgency',z:3,box:{x:200,y:20,width:400,height:100}}),
 ]});
 expect(v.some(x=>x.rule==='occlusion'&&/collides/.test(x.message))).toBe(true);
});

it('measures contrast against the sampled background, not a flat colour',()=>{
 const onDark=checkPlacement({width:1440,height:920,marks:[
  mark({id:'offer',color:'#1d1d1b',behind:{luminance:0.02,sigma:0.01}}),
 ]});
 expect(onDark.some(x=>x.rule==='image-contrast'&&x.severity==='hard')).toBe(true);
 const onLight=checkPlacement({width:1440,height:920,marks:[
  mark({id:'offer',color:'#1d1d1b',behind:{luminance:0.85,sigma:0.01}}),
 ]});
 expect(onLight.some(x=>x.rule==='image-contrast')).toBe(false);
});

it('flags a busy photograph under type', ()=>{
 const v=checkPlacement({width:1440,height:920,marks:[
  mark({id:'offer',color:'#fdf6ec',behind:{luminance:0.1,sigma:0.42}}),
 ]});
 expect(v.some(x=>x.rule==='busy-photo')).toBe(true);
});

it('says nothing about contrast it could not measure',()=>{
 const v=checkPlacement({width:1440,height:920,marks:[mark({id:'offer',color:'#1d1d1b'})]});
 expect(v.filter(x=>x.rule==='image-contrast'||x.rule==='busy-photo')).toHaveLength(0);
});

it('computes WCAG luminance and rejects a malformed colour',()=>{
 expect(luminance('#ffffff')).toBeCloseTo(1,5);
 expect(luminance('#000000')).toBeCloseTo(0,5);
 expect(luminance('nope')).toBeNull();
});

it('measures coverage as a union, not a sum of areas',()=>{
 // Two identical overlapping marks cover a quarter of the frame, not half.
 const d=density({width:1000,height:1000,marks:[
  mark({id:'a',kind:'image',box:{x:0,y:0,width:500,height:500}}),
  mark({id:'b',kind:'image',box:{x:0,y:0,width:500,height:500}}),
 ]});
 expect(d.coverage).toBeGreaterThan(0.2);
 expect(d.coverage).toBeLessThan(0.3);
});

it('reports an empty band and where it sits',()=>{
 const d=density({width:1000,height:1000,marks:[
  mark({id:'top',kind:'image',box:{x:0,y:0,width:1000,height:300}}),
 ]});
 // The bottom 70% is empty.
 expect(d.emptyRow.size).toBeGreaterThan(0.6);
 expect(d.emptyRow.at).toBeGreaterThan(0.25);
 const v=checkPlacement({width:1000,height:1000,marks:[
  mark({id:'top',kind:'image',box:{x:0,y:0,width:1000,height:300}}),
 ]});
 expect(v.some(x=>x.rule==='empty-region'&&/band is completely empty/.test(x.message))).toBe(true);
 expect(v.find(x=>x.rule==='empty-region')!.severity).toBe('principle');
});

it('stays silent on a full frame',()=>{
 const v=checkPlacement({width:1000,height:1000,marks:[
  mark({id:'bleed',kind:'image',box:{x:0,y:0,width:1000,height:1000}}),
 ]});
 expect(v.filter(x=>x.rule==='empty-region')).toHaveLength(0);
});
