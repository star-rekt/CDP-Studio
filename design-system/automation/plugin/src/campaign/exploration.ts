import {hashSeed,type Box} from './variation';
export const EXPLORATION_VERSION='sac-exploration-v1';
export const EXPLORATION_NAMES=['Reference-led','Controlled recombination','High exploration'] as const;
export type Surface='cream'|'white'|'orange'|'green'|'blue';
export type Exploration={level:1|2|3;recipe:'reference'|'paper-band'|'paper-split'|'paper-overlap'|'poster-split'|'poster-stack'|'poster-mosaic';reference:0|1|2;mirror:boolean;surface:Surface;foreground:'ink'|'cream';accent:'Orange'|'Green';paper:string;line:string;circle:string;photoShape:'Rounded'|'Stepped';category:'reference'|'cards'|'feature-grid';columns:1|2|3;brandPhoto:boolean;photoOffset:number;texture:string;description:string};
/** Same seed and engine version replay the campaign identity. Content never enters a random branch. */
export function explorationSet(seed:string):Exploration[]{
 const ordinal=/^\d+$/.test(seed)?Number(seed)>>>0:hashSeed(seed);
 let state=hashSeed(EXPLORATION_VERSION+'|'+seed);const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const pick=<T>(a:readonly T[]):T=>a[Math.floor(random()*a.length)];
 return ([0,1,2] as const).map(i=>{
  const level=(i+1) as 1|2|3,reference=(Math.floor(ordinal/2)%3) as 0|1|2,mirror=ordinal%2===1;
  const recipe:Exploration['recipe']=i===0?'reference':i===1?(['paper-band','paper-split','paper-overlap'] as const)[ordinal%3]:(['poster-split','poster-stack','poster-mosaic'] as const)[ordinal%3];
  const surface:Surface=i===0?'cream':i===1?pick(['white','cream'] as const):pick(['green','orange','blue','cream'] as const);
  const spec:Exploration={level,recipe,reference,mirror,surface,foreground:surface==='blue'?'cream':'ink',accent:pick(['Orange','Green'] as const),paper:pick(['Graphic/Paper/torn-paper-wide','Graphic/Paper/torn-paper-tall']),line:pick(['Graphic/Underline/line-1','Graphic/Underline/line-2','Graphic/Underline/line-3','Graphic/Underline/line-4','Graphic/Underline/line-5','Graphic/Brush/brush-strip']),circle:pick(['Graphic/Circle/circle-1','Graphic/Circle/circle-2','Graphic/Circle/circle-3']),photoShape:i===2?'Stepped':'Rounded',category:i===0?'reference':i===1?'cards':'feature-grid',columns:i===0?1:i===1?2:pick([2,3] as const),brandPhoto:random()>.5,photoOffset:Math.floor(random()*4),texture:pick(['Texture/Halftone','Texture/Topo','Texture/Grunge']),description:''};
  spec.description=(i===0?['Reference collage','Reference photo / display','Reference photo / ticket'][reference]:recipe.replace(/-/g,' '))+' · '+(mirror?'reversed':'forward')+' · '+surface+' · '+spec.category+' · '+(i===0?'native reference graphics':i===1?'paper enclosure + underline':'stepped images + offer emphasis + coupon enclosure');return spec;
 });
}
/** All three levels retain the same business content, formats and hard constraints. */
export function explorationRegions(s:Exploration,w:number,h:number):{copy:Box;photos:Box[]}{
 const b=(x:number,y:number,width:number,height:number)=>({x:x*w,y:y*h,width:width*w,height:height*h});
 const wide=w/h>1.25;let result:{copy:Box;photos:Box[]};
 if(s.level===2){
  if(wide&&s.recipe==='paper-split')result={copy:b(.055,.09,.43,.82),photos:[b(.53,.05,.42,.90)]};
  else if(wide)result={copy:b(.06,.10,.49,.80),photos:[b(.58,.06,.37,.88)]};
  else result={copy:b(.09,s.recipe==='paper-overlap'?.45:.43,.82,s.recipe==='paper-overlap'?.49:.51),photos:[b(.04,.035,.92,s.recipe==='paper-overlap'?.39:.34)]};
 }else if(wide){
  if(s.recipe==='poster-mosaic')result={copy:b(.045,.07,.51,.86),photos:[b(.60,.05,.35,.52),b(.65,.63,.30,.31)]};
  else result={copy:b(.05,.07,.51,.86),photos:[b(.61,.06,.34,.88)]};
 }else if(s.recipe==='poster-stack')result={copy:b(.06,.07,.88,.57),photos:[b(.055,.71,.55,.235),b(.64,.71,.305,.235)]};
 else result={copy:b(.06,.04,.88,.60),photos:[b(.055,.715,.43,.235),b(.515,.69,.43,.26)]};
 if(s.mirror){result.copy.x=w-result.copy.x-result.copy.width;result.photos=result.photos.map(p=>({...p,x:w-p.x-p.width}));}
 return result;
}
export function categoryRows(s:Exploration,count:number,width:number):number[]{
 const cols=width<600?Math.min(2,s.columns):s.columns;const rows:number[]=[];let left=count;
 if(s.category==='feature-grid'&&left){rows.push(1);left--;}
 while(left>0){const n=Math.min(cols,left);rows.push(n);left-=n;}return rows;
}
