import zones from './safe-zones.json';
import type {Violation} from './principles';
import type {Box} from './variation';
import {luminance as lumOf,overlapArea,area as boxArea} from '../shared/measure';

/** What a built frame looks like once it is on the canvas.
 *
 *  These checks read the *output*, not the plan, which is deliberate: a rule
 *  wired into one renderer and not the other is half-built, and this project
 *  has shipped that bug more than once. A frame is a frame whichever renderer
 *  drew it.
 */
export type PlacedMark={
 id:string;
 role:string;
 box:Box;
 /** Paint order. Higher sits on top, so only a higher z can occlude. */
 z:number;
 kind:'text'|'image'|'surface'|'graphic';
 /** The mark's own ink colour, for the contrast check. */
 color?:string|null;
 /** Mean luminance and luminance spread of the pixels actually behind the
  *  mark, sampled from the rendered frame. Absent when sampling did not run. */
 behind?:{luminance:number;sigma:number};
};
export type PlacedScene={width:number;height:number;marks:PlacedMark[]};

type Reserve={top:number;bottom:number;left:number;right:number};
type Format={size:[number,number];name:string;reserve:Reserve;centreCrop?:[number,number];why:string};
const FORMATS=zones.formats as Format[];
const CONTRAST=zones.contrast;
const DENSITY=zones.density;

const area=boxArea, overlap=overlapArea;
const inside=(outer:Box,inner:Box,slack=1)=>inner.x>=outer.x-slack&&inner.y>=outer.y-slack
 &&inner.x+inner.width<=outer.x+outer.width+slack&&inner.y+inner.height<=outer.y+outer.height+slack;

/** The format entry for a frame size, if this is a placement with reserves.
 *  Matched with a tolerance because an export can be a pixel or two out. */
export const formatFor=(w:number,h:number):Format|undefined=>
 FORMATS.find(f=>Math.abs(w-f.size[0])<=4&&Math.abs(h-f.size[1])<=4);

/** The rectangle platform chrome leaves usable. */
export function safeBox(w:number,h:number):Box|null{
 const f=formatFor(w,h);if(!f)return null;
 const r=f.reserve;
 return {x:w*r.left,y:h*r.top,width:w*(1-r.left-r.right),height:h*(1-r.top-r.bottom)};
}

/** The central region a placement may crop to, for formats that get cropped. */
export function centreCropBox(w:number,h:number):Box|null{
 const f=formatFor(w,h);if(!f||!f.centreCrop)return null;
 const [cw,ch]=f.centreCrop;
 return {x:(w-cw)/2,y:(h-ch)/2,width:Math.min(cw,w),height:Math.min(ch,h)};
}

/** Re-exported so callers and tests keep one import site. The formula itself
 *  lives in shared/measure.ts, which is host-free for exactly the reason this
 *  module needed its own copy: the rules must unit-test without Figma. */
export const luminance=lumOf;
const ratio=(a:number,b:number)=>(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);

/** How much of the frame carries anything, and where the holes are.
 *
 *  A union on a raster, never a sum of areas: a collage overlaps itself by
 *  design, so summing rectangles reports more than 100% and misses the holes.
 *  Returns coverage plus the widest fully empty horizontal and vertical band,
 *  which is what reads as negative space in a composition.
 */
export function density(scene:PlacedScene,grid=64):{
 coverage:number;emptyRow:{at:number;size:number};emptyCol:{at:number;size:number};
}{
 const cell:boolean[][]=Array.from({length:grid},()=>new Array<boolean>(grid).fill(false));
 const cw=scene.width/grid,ch=scene.height/grid;
 for(const m of scene.marks){
  if(area(m.box)<=0)continue;
  const x0=Math.max(0,Math.floor(m.box.x/cw)),x1=Math.min(grid-1,Math.ceil((m.box.x+m.box.width)/cw)-1);
  const y0=Math.max(0,Math.floor(m.box.y/ch)),y1=Math.min(grid-1,Math.ceil((m.box.y+m.box.height)/ch)-1);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   // Centre-point test, so a mark grazing a cell does not claim it.
   const px=(x+0.5)*cw,py=(y+0.5)*ch;
   if(px>=m.box.x&&px<=m.box.x+m.box.width&&py>=m.box.y&&py<=m.box.y+m.box.height)cell[y][x]=true;
  }
 }
 let filled=0;
 for(let y=0;y<grid;y++)for(let x=0;x<grid;x++)if(cell[y][x])filled++;
 const run=(empty:(i:number)=>boolean)=>{
  let best={at:0,size:0},start=-1;
  for(let i=0;i<=grid;i++){
   const e=i<grid&&empty(i);
   if(e&&start<0)start=i;
   if(!e&&start>=0){if(i-start>best.size)best={at:start/grid,size:(i-start)/grid};start=-1;}
  }
  return best;
 };
 return {
  coverage:filled/(grid*grid),
  emptyRow:run(y=>cell[y].every(v=>!v)),
  emptyCol:run(x=>cell.every(r=>!r[x])),
 };
}

/** Marks that carry meaning and so must survive a crop or an overlay. */
const MEANING=new Set<PlacedMark['kind']>(['text','graphic']);

/**
 * The three placement rules: nothing is drawn over the copy, nothing that
 * matters sits under platform chrome, and type has enough contrast against
 * what is actually behind it.
 *
 * Deliberately separate from `principles.check`, which validates an authored
 * semantic graph. These rules need no predicates and no roles from the
 * vocabulary, so they can run on any frame including one replayed from a
 * reference, where no semantic graph exists.
 */
export function checkPlacement(scene:PlacedScene):Violation[]{
 const v:Violation[]=[];
 const add=(rule:string,severity:Violation['severity'],mark:string,message:string)=>
  v.push({rule,severity,mark,message});
 const texts=scene.marks.filter(m=>m.kind==='text'&&area(m.box)>4);

 // occlusion: imagery or a field painted on top of type.
 for(const t of texts){
  const a=area(t.box);if(a<=0)continue;
  for(const o of scene.marks){
   if(o.id===t.id||o.z<=t.z)continue;
   // Only an opaque surface can bury type. A vector emphasis mark is allowed
   // to cross its own target, and `principles.negative-space` already judges
   // whether it crossed something it does not own.
   if(o.kind!=='image'&&o.kind!=='surface')continue;
   const cover=overlap(o.box,t.box)/a;
   if(cover>0.08)
    add('occlusion','hard',t.id,
     `${o.role} "${o.id}" is painted over ${Math.round(cover*100)}% of this copy; it sits above it in the layer order`);
  }
  // Two pieces of copy in the same place is a collision, never a design.
  for(const u of texts){
   if(u.id<=t.id)continue;
   const o=overlap(t.box,u.box);
   if(o>Math.min(a,area(u.box))*0.02)
    add('occlusion','hard',t.id,
     `collides with ${u.role} "${u.id}" over ${Math.round(o/Math.min(a,area(u.box))*100)}% of the smaller box`);
  }
 }

 // safe-zone: platform chrome and centre-cropping.
 const safe=safeBox(scene.width,scene.height);
 if(safe){
  const f=formatFor(scene.width,scene.height)!;
  for(const m of scene.marks){
   if(!MEANING.has(m.kind)||area(m.box)<=4)continue;
   if(!inside(safe,m.box))
    add('safe-zone','hard',m.id,
     `${m.role} leaves the ${f.name} safe area (${Math.round(safe.x)},${Math.round(safe.y)} ${Math.round(safe.width)}x${Math.round(safe.height)}); it will be covered by platform chrome or trimmed`);
  }
  const crop=centreCropBox(scene.width,scene.height);
  if(crop)for(const m of scene.marks){
   if(!MEANING.has(m.kind)||area(m.box)<=4)continue;
   if(!inside(crop,m.box))
    add('safe-zone','hard',m.id,
     `${m.role} falls outside the central ${Math.round(crop.width)}x${Math.round(crop.height)} region; a square centre-crop of this ${f.name} asset would cut it`);
  }
 }

 // image-contrast: measured against the pixels behind the type.
 for(const t of texts){
  if(!t.behind||!t.color)continue;
  const ink=lumOf(t.color);if(ink===null)continue;
  const r=ratio(ink,t.behind.luminance);
  if(r<CONTRAST.minRatio)
   add('image-contrast','hard',t.id,
    `${t.role} reads at ${r.toFixed(2)}:1 against the sampled background; below the ${CONTRAST.minRatio}:1 floor`);
  else if(r<CONTRAST.reviewRatio)
   add('image-contrast','principle',t.id,
    `${t.role} reads at ${r.toFixed(2)}:1 against the sampled background; under review threshold ${CONTRAST.reviewRatio}:1`);
  if(t.behind.sigma>CONTRAST.busyBackgroundSigma)
   add('busy-photo','principle',t.id,
    `${t.role} sits on a background varying by ${t.behind.sigma.toFixed(2)} in luminance; move the copy to a quieter region or give it an opaque backing`);
 }

 // empty-region: the frame reads as unfinished. Advisory -- space can be a
 // choice, and only a designer can tell a decision from a dropped element.
 if(scene.marks.length){
  const d=density(scene);
  if(d.coverage<DENSITY.minCoverage)
   add('empty-region','principle','frame',
    `only ${Math.round(d.coverage*100)}% of the frame carries anything (floor ${Math.round(DENSITY.minCoverage*100)}%); elements may have been dropped or the type set too small`);
  if(d.emptyRow.size>DENSITY.maxEmptyBand)
   add('empty-region','principle','frame',
    `a ${Math.round(d.emptyRow.size*100)}% tall band is completely empty, starting ${Math.round(d.emptyRow.at*100)}% down the frame`);
  if(d.emptyCol.size>DENSITY.maxEmptyBand)
   add('empty-region','principle','frame',
    `a ${Math.round(d.emptyCol.size*100)}% wide column is completely empty, starting ${Math.round(d.emptyCol.at*100)}% across the frame`);
 }

 return v;
}
