import {hashSeed,type Box} from './variation';
import {sample,DEGREES,degreeName,enforcementOf,type Degree,type Choice} from './guide';
export const EXPLORATION_VERSION='sac-exploration-v2';
export const EXPLORATION_NAMES=DEGREES.map(degreeName) as readonly string[];
export type Surface='cream'|'white'|'orange'|'green'|'blue';

/** Concrete families each guide device can resolve to. The guide names the device; the
 *  seed picks which member of that family is used. */
const DEVICE_FAMILIES:Record<string,readonly string[]>={
 'brush-slab':['Graphic/Brush/brush-strip'],
 'torn-badge':['Graphic/Paper/torn-paper-wide','Graphic/Paper/torn-paper-tall'],
 'torn-edge':['Graphic/Paper/torn-paper-wide'],
 ring:['Graphic/Circle/circle-1','Graphic/Circle/circle-2','Graphic/Circle/circle-3'],
 burst:['Graphic/Burst/burst-01','Graphic/Burst/burst-02'],
 arrow:['Graphic/Arrow/arrow-01','Graphic/Arrow/arrow-02','Graphic/Arrow/arrow-05','Graphic/Arrow/arrow-07',
        'Graphic/Arrow/arrow-09','Graphic/Arrow/arrow-12','Graphic/Arrow/arrow-14','Graphic/Arrow/arrow-16'],
 underline:['Graphic/Underline/line-1','Graphic/Underline/line-2','Graphic/Underline/line-3',
            'Graphic/Underline/line-4','Graphic/Underline/line-5'],
 contour:['Graphic/Contour/Step-3','Graphic/Contour/Step-6','Graphic/Contour/Arch-3','Graphic/Contour/Arch-6'],
 none:[]};
/** Guide image treatments map onto the renderer's existing region recipes. */
const TREATMENT_RECIPE:Record<string,Exploration['recipe']>={
 'full-bleed':'poster-split','panel-beside':'paper-split','band-above':'paper-band',
 'stepped-container':'poster-stack','cutout-collage':'poster-mosaic'};
const GUIDE_SURFACE:Record<string,Surface>={photo:'cream',cream:'cream',red:'orange',navy:'blue',white:'white'};

export type Exploration={level:1|2|3;degree:Degree;enforcement:'hard'|'advisory';choice:Choice;
 recipe:'reference'|'paper-band'|'paper-split'|'paper-overlap'|'poster-split'|'poster-stack'|'poster-mosaic';
 reference:0|1|2;mirror:boolean;surface:Surface;foreground:'ink'|'cream';accent:'Orange'|'Green';
 paper:string;line:string;circle:string;device:string;deviceFamily:string|null;target:string;graphicCount:number;
 prefixOrientation:string;couponPosition:string;align:string;lockupLayout:string;
 offerTreatment:string;offerTexture:string;crop:string;
 photoShape:'Rounded'|'Stepped';category:'reference'|'cards'|'feature-grid';columns:1|2|3;
 brandPhoto:boolean;photoOffset:number;texture:string;description:string};

/** Every choice comes from the authored guide. Content never enters a random branch. */
export function explorationSet(seed:string):Exploration[]{
 return DEGREES.map((degree,i)=>{
  const level=(i+1) as 1|2|3,choice=sample(degree,seed);
  const r=(k:string)=>hashSeed(EXPLORATION_VERSION+'|'+seed+'|'+degree+'|'+k)/4294967296;
  const pick=<T>(a:readonly T[],k:string):T=>a[Math.floor(r(k)*a.length)%Math.max(1,a.length)];
  const device=choice['graphic.device']??'none';
  const family=DEVICE_FAMILIES[device]??[];
  const deviceFamily=family.length?pick(family,'family'):null;
  const surface=GUIDE_SURFACE[choice['colour.surface']??'cream']??'cream';
  const recipe:Exploration['recipe']=level===1?'reference':TREATMENT_RECIPE[choice['image.treatment']??'full-bleed'];
  const spec:Exploration={
   level,degree,enforcement:enforcementOf(degree),choice,recipe,
   reference:Math.floor(r('reference')*3) as 0|1|2,
   mirror:(choice['text.copySide']??'right')==='left',
   surface,foreground:surface==='blue'?'cream':'ink',
   accent:(choice['colour.accentHue']??'red-orange')==='green'?'Green':'Orange',
   paper:deviceFamily&&/Paper|Brush/.test(deviceFamily)?deviceFamily:pick(DEVICE_FAMILIES['torn-badge'],'paper'),
   line:deviceFamily&&/Underline|Brush/.test(deviceFamily)?deviceFamily:pick(DEVICE_FAMILIES.underline,'line'),
   circle:deviceFamily&&/Circle/.test(deviceFamily)?deviceFamily:pick(DEVICE_FAMILIES.ring,'circle'),
   device,deviceFamily,target:choice['graphic.target']??'offer',
   graphicCount:Number(choice['graphic.count']??'1'),
   prefixOrientation:choice['text.prefixOrientation']??'horizontal',
   couponPosition:choice['text.couponPosition']??'below',
   align:choice['text.align']??'Left',
   lockupLayout:choice['text.lockupLayout']??'Stacked',
   offerTreatment:choice['colour.offerTreatment']??'same-as-neighbours',
   offerTexture:choice['type.offerTexture']??'plain',
   crop:choice['image.crop']??'centred',
   photoShape:(choice['image.treatment']??'')==='stepped-container'?'Stepped':'Rounded',
   category:level===1?'reference':level===2?'cards':'feature-grid',
   columns:(level===1?1:pick([2,3] as const,'columns')) as 1|2|3,
   brandPhoto:r('brandPhoto')>.5,photoOffset:Math.floor(r('photoOffset')*4),
   texture:pick(['Texture/Halftone','Texture/Topo','Texture/Grunge'],'texture'),description:''};
  spec.description=[degreeName(degree),choice['image.treatment']??recipe,
   spec.mirror?'copy left':'copy right',surface,
   device==='none'?'no accent':device+' on '+spec.target,
   spec.prefixOrientation==='rotated-90'?'rotated prefix':'horizontal prefix',
   'coupon '+spec.couponPosition].join(' · ');
  return spec;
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
