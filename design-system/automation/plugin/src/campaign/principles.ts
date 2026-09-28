import semantics from '../library/semantics.json';
import geometryData from '../library/graphic-geometry.json';
import type {Box} from './variation';

/** Verified per-asset geometry, derived from the source SVGs. */
type Geom={viewBox:[number,number];kind:string;sourceAspect:number;aspectTolerance:number;
 safeInterior?:{x:number;y:number;width:number;height:number}|null};
const ASSETS=(geometryData as unknown as {assets:Record<string,Geom>}).assets;
export const geom=(family:string):Geom|undefined=>ASSETS[family.split('/').pop()??family];

/**
 * Executable form of the authored design principles and compatibility rules.
 * A composition is a semantic graph: every mark carries a role, and every non-ambient mark
 * carries a predicate naming an explicit target. The checker answers "is this composition
 * licensed and legible", never "is this composition good" -- the authored judgmentBoundary
 * is explicit that a valid graph can still look poor.
 */
export type Role=(typeof semantics.roles)[number];
export type Mark={id:string;role:string;box:Box;fontSize?:number;
 /** Unit vector the mark's gesture actually points along; required for pointers. */
 direction?:[number,number];
 relation?:{predicate:string;target:string};dominant?:boolean};
export type Scene={width:number;height:number;marks:Mark[]};
export type Violation={rule:string;severity:'hard'|'principle';mark:string;message:string};

const JUDGMENT_BOUNDARY=semantics.judgmentBoundary;
const PREDICATES=semantics.predicates as {predicate:string;from:string[];to:string[]}[];
/** Roles that only ever decorate; everything else must justify itself with a predicate. */
const AMBIENT=new Set(['subject','image','category','offer']);
const TEXT=new Set(['offer','qualifier','coupon','urgency','cta']);
const EMPHASIS=new Set(['enclosure','underline','pointer','contour','container']);

const area=(b:Box)=>Math.max(0,b.width)*Math.max(0,b.height);
const centre=(b:Box)=>({x:b.x+b.width/2,y:b.y+b.height/2});
const overlap=(a:Box,b:Box)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))
                            *Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
const contains=(outer:Box,inner:Box)=>outer.x<=inner.x+.5&&outer.y<=inner.y+.5
 &&outer.x+outer.width>=inner.x+inner.width-.5&&outer.y+outer.height>=inner.y+inner.height-.5;

export function check(scene:Scene,opts:{minFontSize?:number}={}):Violation[] {
 const v:Violation[]=[];
 const by=new Map(scene.marks.map(m=>[m.id,m]));
 const add=(rule:string,severity:Violation['severity'],mark:string,message:string)=>v.push({rule,severity,mark,message});
 const frame={x:0,y:0,width:scene.width,height:scene.height};

 for(const m of scene.marks){
  // hard: semantic-edges -- role must exist, and a non-ambient mark needs a licensed target.
  if(!(semantics.roles as string[]).includes(m.role)){
   add('semantic-edges','hard',m.id,`role "${m.role}" is not in the semantic vocabulary`);continue;
  }
  if(!AMBIENT.has(m.role)){
   if(!m.relation){add('semantic-edges','hard',m.id,`${m.role} has no predicate or target; every non-ambient mark states its intent`);}
   else{
    const target=by.get(m.relation.target);
    const p=PREDICATES.find(x=>x.predicate===m.relation!.predicate);
    if(!p)add('semantic-edges','hard',m.id,`unknown predicate "${m.relation.predicate}"`);
    else if(!target)add('semantic-edges','hard',m.id,`target "${m.relation.target}" does not exist`);
    else{
     if(!p.from.includes(m.role))add('semantic-edges','hard',m.id,`${m.role} may not be the source of ${p.predicate}`);
     if(!p.to.includes(target.role))add('semantic-edges','hard',m.id,`${p.predicate} may not target ${target.role}`);
    }
   }
  }
  // bounds
  if(!contains(frame,m.box))add('format-adaptation','hard',m.id,'mark falls outside the composition bounds');
  // legibility / copy-fit
  if(TEXT.has(m.role)&&m.fontSize!==undefined&&m.fontSize<(opts.minFontSize??11))
   add('legibility-and-accessibility','principle',m.id,`text renders at ${m.fontSize}px; below the legible floor`);
 }

 // accent-budget: one dominant emphasis per target region.
 const dominantPerTarget=new Map<string,string[]>();
 for(const m of scene.marks){
  if(!m.relation||!EMPHASIS.has(m.role)||m.dominant===false)continue;
  const list=dominantPerTarget.get(m.relation.target)??[];list.push(m.id);dominantPerTarget.set(m.relation.target,list);
 }
 for(const [target,ids] of dominantPerTarget) if(ids.length>1)
  for(const id of ids) add('accent-budget','hard',id,`${ids.length} dominant emphasis marks target "${target}"; only one is permitted`);

 for(const m of scene.marks){
  if(!m.relation)continue;
  const target=by.get(m.relation.target);
  if(!target)continue;

  // negative-space: a mark must not sit on glyphs it does not own.
  if(EMPHASIS.has(m.role))for(const other of scene.marks){
   if(other.id===m.id||other.id===target.id||!TEXT.has(other.role))continue;
   const o=overlap(m.box,other.box);
   if(o>area(other.box)*.25)
    add('negative-space','principle',m.id,`covers ${Math.round(o/area(other.box)*100)}% of unrelated ${other.role} "${other.id}"`);
  }

  // gestalt-closure: an enclosure must hold its target in its safe interior, not cross it.
  if(m.relation.predicate==='emphasizes'&&m.role==='enclosure'){
   const g=m.id.includes('/')?geom(m.id):undefined,s=g?.safeInterior;
   const inner=s?{x:m.box.x+s.x*m.box.width,y:m.box.y+s.y*m.box.height,
                  width:s.width*m.box.width,height:s.height*m.box.height}:m.box;
   if(!contains(inner,target.box))
    add('gestalt-closure','principle',m.id,`enclosure cuts through "${target.id}" instead of containing it`);
  }

  // proximity: emphasis stays with the thing it modifies.
  if(EMPHASIS.has(m.role)){
   const a=centre(m.box),b=centre(target.box);
   const reach=Math.max(target.box.width,target.box.height)*1.5+Math.max(m.box.width,m.box.height)*.5;
   if(Math.hypot(a.x-b.x,a.y-b.y)>reach)
    add('proximity','principle',m.id,`sits ${Math.round(Math.hypot(a.x-b.x,a.y-b.y))}px from "${target.id}"; emphasis must stay with its target`);
  }

  // movement: a pointer must lead toward its target, never away or off-canvas.
  if(m.role==='pointer'){
   const a=centre(m.box),b=centre(target.box);
   if(!contains(frame,m.box))add('movement','principle',m.id,'pointer leaves the composition');
   const gap=Math.hypot(a.x-b.x,a.y-b.y);
   const reach=Math.max(m.box.width,m.box.height)*1.5+Math.max(target.box.width,target.box.height)*.5;
   if(gap>reach)
    add('movement','principle',m.id,`points at "${m.relation.target}" from ${Math.round(gap)}px away; the relationship does not read`);
   if(m.direction){
    const want=Math.atan2(b.y-a.y,b.x-a.x),got=Math.atan2(m.direction[1],m.direction[0]);
    let d=Math.abs(want-got);if(d>Math.PI)d=Math.PI*2-d;
    const deg=Math.round(d*180/Math.PI);
    if(deg>60)add('movement','principle',m.id,`gesture points ${deg}deg away from "${m.relation.target}"; it leads out of the composition`);
   }
  }
 }

 // hierarchy: the offer stays the dominant piece of copy.
 const texts=scene.marks.filter(m=>TEXT.has(m.role));
 const offer=texts.find(m=>m.role==='offer');
 if(offer)for(const t of texts)
  if(t.role!=='offer'&&area(t.box)>area(offer.box))
   add('hierarchy','principle',t.id,`${t.role} outweighs the offer; the primary focal role must stay dominant`);

 return v;
}

/** Group violations for reporting. Hard rules block; principles are review findings. */
export function report(v:Violation[]){
 const hard=v.filter(x=>x.severity==='hard');
 return {total:v.length,blocking:hard.length,advisory:v.length-hard.length,
  byRule:[...new Set(v.map(x=>x.rule))].map(r=>({rule:r,count:v.filter(x=>x.rule===r).length})),
  violations:v,judgmentBoundary:JUDGMENT_BOUNDARY};
}

/** Findings collected during a build, drained into the campaign report. */
export const findings:{asset:string;violations:Violation[]}[]=[];
/** Guide requests the design system cannot express yet. This is the capability backlog. */
export const unmetRequests:{asset:string;requests:string[]}[]=[];
export function recordUnmet(asset:string,requests:string[]){unmetRequests.push({asset,requests});}
/**
 * Degrees that enforce 'advisory' downgrade every hard violation to a review finding: level 3
 * is allowed to leave the observed envelope deliberately, but never silently.
 */
export function recordScene(asset:string,scene:Scene,enforcement:'hard'|'advisory'='hard'){
 const v=check(scene).map(x=>enforcement==='advisory'?{...x,severity:'principle' as const}:x);
 if(v.length)findings.push({asset,violations:v});
 return v;
}
