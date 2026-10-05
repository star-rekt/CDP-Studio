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
export const TREATMENT_RECIPE:Record<string,Exploration['recipe']>={
 'full-bleed':'poster-split','panel-beside':'paper-split','band-above':'paper-band',
 'stepped-container':'poster-stack','cutout-collage':'poster-mosaic'};
const GUIDE_SURFACE:Record<string,Surface>={photo:'cream',cream:'cream',red:'orange',navy:'blue',white:'white'};

export type Exploration={level:1|2|3;degree:Degree;enforcement:'hard'|'advisory';choice:Choice;
 recipe:'reference'|'paper-band'|'paper-split'|'poster-split'|'poster-stack'|'poster-mosaic';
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
  else result={copy:b(.09,.43,.82,.51),photos:[b(.04,.035,.92,.34)]};
 }else if(wide){
  if(s.recipe==='poster-mosaic')result={copy:b(.045,.07,.51,.86),photos:[b(.60,.05,.35,.52),b(.65,.63,.30,.31)]};
  else result={copy:b(.05,.07,.51,.86),photos:[b(.61,.06,.34,.88)]};
 }else if(s.recipe==='poster-stack')result={copy:b(.06,.07,.88,.57),photos:[b(.055,.71,.55,.235),b(.64,.71,.305,.235)]};
 else result={copy:b(.06,.04,.88,.60),photos:[b(.055,.715,.43,.235),b(.515,.69,.43,.26)]};
 if(s.mirror){result.copy.x=w-result.copy.x-result.copy.width;result.photos=result.photos.map(p=>({...p,x:w-p.x-p.width}));}
 return result;
}
/**
 * Whether the chosen image treatment produces a composition no other treatment would have
 * produced at this size. Treatments differ in two visible ways -- the regions they lay out and
 * the photo shape they cut -- so both are compared. Rather than hardcode which ones collapse,
 * this measures the alternatives the guide could have chosen instead, so the answer stays
 * correct as region geometry changes. The renderer reports a collapse as an unmet request
 * rather than appearing to have honoured a choice it flattened.
 */
export function treatmentIsDistinct(s:Exploration,w:number,h:number):boolean{
 if(s.level===1)return true; // level 1 pins the reference layout by design, not by collapse.
 const shape=(treatment:string)=>JSON.stringify([
  explorationRegions({...s,recipe:TREATMENT_RECIPE[treatment]},w,h),
  treatment==='stepped-container'?'Stepped':'Rounded']);
 const chosen=s.choice['image.treatment']??'full-bleed';
 const mine=shape(chosen);
 return !Object.keys(TREATMENT_RECIPE).some(t=>t!==chosen&&shape(t)===mine);
}
export function categoryRows(s:Exploration,count:number,width:number):number[]{
 const cols=width<600?Math.min(2,s.columns):s.columns;const rows:number[]=[];let left=count;
 if(s.category==='feature-grid'&&left){rows.push(1);left--;}
 while(left>0){const n=Math.min(cols,left);rows.push(n);left-=n;}return rows;
}

/** Regions for a measured archetype, rather than a seeded recipe.
 *
 *  This is what a reference board actually contributes: the shape of the
 *  composition. `copySide` is the half the type occupies, so the subject sits
 *  opposite it — the occlusion crop with type in the negative space is
 *  full-bleed photography plus a copy box in the empty half, not a layout the
 *  renderer invents. */
export function groundedRegions(archetype:string,copySide:string,w:number,h:number):{copy:Box;photos:Box[];fullBleed:boolean}{
 const b=(x:number,y:number,width:number,height:number)=>({x:x*w,y:y*h,width:width*w,height:height*h});
 const left=copySide!=='R';                       // 'C' composes like left; only 'R' mirrors
 const tall=h/w>1.1;
 switch(archetype){
  case 'full-bleed-subject-opposite':{
   // Type occupies one half; the photograph runs under the whole frame so the
   // subject can be cropped into the other half.
   const copy=tall?b(.08,.52,.84,.40):(left?b(.055,.18,.40,.64):b(.545,.18,.40,.64));
   return {copy,photos:[b(0,0,1,1)],fullBleed:true};
  }
  case 'collage':{
   const colX=left?.58:.045, copyX=left?.045:.46;
   const n=tall?3:4, gap=.012, th=(0.90-gap*(n-1))/n;
   return {copy:b(copyX,.10,.40,.78),
    photos:Array.from({length:n},(_,i)=>b(colX,.05+i*(th+gap),.395,th)),fullBleed:false};
  }
  case 'band':
   return tall
    ? {copy:b(.08,.06,.84,.40),photos:[b(0,.50,1,.50)],fullBleed:false}
    : {copy:b(.055,.10,.52,.76),photos:[b(0,.56,1,.44)],fullBleed:false};
  case 'saturated-field':
   return {copy:left?b(.055,.16,.48,.68):b(.47,.16,.48,.68),
    photos:[left?b(.60,0,.40,1):b(0,0,.40,1)],fullBleed:false};
  case 'flat-field-grain-type':
  default:
   // Type carries the whole frame; no photography to sit against.
   return {copy:b(.07,.16,.86,.68),photos:[],fullBleed:false};
 }
}

/** Builds a layout FROM the reference's design variables.
 *
 *  The rectangles are the reference's own, scaled to this frame — not a recipe
 *  selected by an archetype name. Everything the renderer used to decide is an
 *  input here: where the type sits, how many tiles there are, where each one
 *  goes, whether a ground covers the frame.
 *
 *  Aspect change is the one place a reference cannot simply be copied. Frame
 *  fractions transfer exactly when the target matches the reference's shape;
 *  when it does not, the tiles are re-flowed into the same area and the caller
 *  is told, because a silently distorted grid looks like a bug in the layout. */
/** Regions taken from the reference's own measured variables.
 *
 *  Both renderers used to place the copy from a table keyed on the archetype —
 *  `groundedRegions(archetype, copySide, w, h)` — or, in finishedHero, from
 *  `layoutFromVariables(bundle.vars, ...)` whose `vars` is the LIVE board
 *  measurement and is null on every token-less build, falling through to a
 *  hardcoded box. Either way the reference's own copy rect never placed
 *  anything, and once the archetype stopped cycling all three variants came out
 *  identical. This is what makes a variant's moved copyX, copyW and align
 *  visible on the board.
 */
export function regionsFromReference(
 rv:{copyX:number;copyY:number;copyW:number;copyH:number;
     photoRects:Array<[number,number,number,number]>;bleed:boolean;
     groundRole:string;photoRadiusK:number},
 w:number,h:number,
):{copy:Box;photos:Box[];ground:Box|null;radius:number|null;reflowed:boolean;note?:string}{
 const copy:Box={x:rv.copyX*w,y:rv.copyY*h,width:rv.copyW*w,height:rv.copyH*h};
 const photos:Box[]=rv.photoRects.map(r=>({x:r[0]*w,y:r[1]*h,width:r[2]*w,height:r[3]*h}));
 // A bleed ground is the frame itself; a texture or accent ground is a field.
 const ground:Box|null=rv.groundRole==='none'?null:{x:0,y:0,width:w,height:h};
 // Radius is carried as a fraction of the element's own short side, so it has to
 // be resolved against the largest photograph rather than against the frame.
 const biggest=rv.photoRects.slice().sort((a,b)=>b[2]*b[3]-a[2]*a[3])[0];
 const radius=biggest&&rv.photoRadiusK>0
  ? Math.round(rv.photoRadiusK*Math.min(biggest[2]*w,biggest[3]*h)) : null;
 return {copy,photos,ground,radius,reflowed:false};
}

export function layoutFromVariables(
 vars:{typeBlock:{x:number;y:number;w:number;h:number}|null;photos:{x:number;y:number;w:number;h:number}[];ground:{x:number;y:number;w:number;h:number}|null;radius:number|null},
 refAspect:number,w:number,h:number,
):{copy:Box;photos:Box[];ground:Box|null;radius:number|null;reflowed:boolean;note?:string}{
 const px=(r:{x:number;y:number;w:number;h:number}):Box=>({x:r.x*w,y:r.y*h,width:r.w*w,height:r.h*h});
 const aspect=w/h,drift=Math.abs(aspect-refAspect)/refAspect;
 const copy=vars.typeBlock?px(vars.typeBlock):{x:w*.055,y:h*.12,width:w*.44,height:h*.5};
 const ground=vars.ground?px(vars.ground):null;
 if(!vars.photos.length)return {copy,photos:[],ground,radius:vars.radius,reflowed:false};
 if(drift<=0.15)return {copy,photos:vars.photos.map(px),ground,radius:vars.radius,reflowed:false};
 // Re-flow: keep the tiles' bounding area and their count and order, and divide
 // it the way the reference divided its own, rather than stretching each tile.
 const bx=Math.min(...vars.photos.map(p=>p.x)),by=Math.min(...vars.photos.map(p=>p.y));
 const bw=Math.max(...vars.photos.map(p=>p.x+p.w))-bx,bh=Math.max(...vars.photos.map(p=>p.y+p.h))-by;
 const cols=new Set(vars.photos.map(p=>Math.round(p.x*20))).size;
 const rows=Math.ceil(vars.photos.length/cols),gap=0.012;
 const cw=(bw-gap*(cols-1))/cols,ch=(bh-gap*(rows-1))/rows;
 const photos=vars.photos.map((_,i)=>px({
  x:bx+(i%cols)*(cw+gap),y:by+Math.floor(i/cols)*(ch+gap),w:cw,h:ch}));
 return {copy,photos,ground,radius:vars.radius,reflowed:true,
  note:`Reference is ${refAspect.toFixed(2)}:1 and this frame is ${aspect.toFixed(2)}:1; tiles re-flowed into a ${cols}x${rows} grid rather than stretched.`};
}

/** Replays a reference board's structural elements onto a frame.
 *
 *  The renderer does not know what any element IS. It knows the element had an
 *  outline, a fill and possibly a border, and reproduces those at the scaled
 *  position. A cut-out mask with a coloured edge comes back because its path,
 *  fill and stroke were recorded -- not because anything here recognises it.
 *  The same code reproduces a plain tile, a colour field or a plate. */
export type ReplayElement={
 box:Box;kind:'vector'|'rect'|'frame';path:{windingRule:string;data:string}[]|null;
 fill:'image'|'solid'|'gradient'|'none';fillColor:string|null;
 strokeColor:string|null;strokeWeight:number|null;strokeAlign:string|null;
 radius:number|null;holdsText:boolean;coversFrame:boolean;
 /** Present only when the element came from an interpreted spec. */
 role?:string;
};
export function replayElements(
 elements:{x:number;y:number;w:number;h:number;kind:'vector'|'rect'|'frame';
  path:{windingRule:string;data:string}[]|null;fill:'image'|'solid'|'gradient'|'none';
  fillColor:string|null;strokeColor:string|null;strokeW:number|null;strokeAlign:string|null;
  radius:number|null;holdsText:boolean;coversFrame:boolean;z:number}[],
 w:number,h:number,
):ReplayElement[]{
 // A reference often carries a shape twice -- an outline and a filled copy at
 // the same coordinates, used for masking. Replaying both stacks two
 // photographs, which is the small-on-top-of-big duplicate.
 // Logos and wordmarks arrive as dozens of letterform vectors. They are not
 // structure, and replaying them scatters debris across the board. Structure is
 // large and few; debris is small and numerous -- so filter on size, and keep
 // only the largest handful.
 const MIN_AREA=0.004, MAX_ELEMENTS=12;
 const kept=elements
  .filter(e=>e.fill!=='none'||e.strokeColor)
  .filter(e=>e.w>0.01&&e.h>0.01)
  .filter(e=>e.w*e.h>=MIN_AREA)
  .filter((e,i,all)=>{
   if(e.fill!=='image')return true;
   const inside=all.some((o,j)=>j!==i&&o.fill==='image'&&!o.coversFrame&&!e.coversFrame
    &&e.x>=o.x-0.005&&e.y>=o.y-0.005&&e.x+e.w<=o.x+o.w+0.005&&e.y+e.h<=o.y+o.h+0.005
    &&(e.w*e.h)<(o.w*o.h)*0.999);
   return !inside;
  })
  // A small element that exists only to sit behind copy is a plate. The
  // renderer builds its own CTA and caption plates, so replaying the
  // reference's leaves an empty dark rectangle over the copy.
  .filter(e=>!(e.holdsText&&!e.coversFrame&&e.fill!=='image'&&e.w*e.h<0.06));
 const structural=kept.length>MAX_ELEMENTS
  ? kept.slice().sort((a,b)=>b.w*b.h-a.w*a.h).slice(0,MAX_ELEMENTS)
  : kept;
 return structural
  .slice().sort((a,b)=>a.z-b.z).map(e=>{
  const box:Box={x:e.x*w,y:e.y*h,width:e.w*w,height:e.h*h};
  return {box,kind:e.kind,path:e.path,fill:e.fill,fillColor:e.fillColor,
   strokeColor:e.strokeColor,
   // Recorded as a fraction of the element's width, so a 6.5px edge on a
   // 1080 board becomes the right weight on a 375 one.
   strokeWeight:e.strokeW!=null?Math.max(0.5,e.strokeW*box.width):null,
   strokeAlign:e.strokeAlign,radius:e.radius,holdsText:e.holdsText,coversFrame:e.coversFrame};
 });
}

/** Generates a photograph outline that staircases around the copy.
 *
 *  The reference interlocks type and photography: the photo's edge steps in and
 *  out to follow each line of copy, so the type reads in the negative space
 *  rather than on top of the image. A captured path cannot do this, because the
 *  staircase is a function of the copy that happens to be set — a three-line
 *  offer and a five-line one need different notches.
 *
 *  `lines` are the laid-out copy boxes in the element's own coordinates, top to
 *  bottom. The photo occupies the side away from them. Returns SVG path data
 *  sized to w x h, or null when the copy does not intrude on the photo at all.
 */
export function notchPath(
 lines:{x:number;y:number;width:number;height:number}[],
 w:number,h:number,pad:number,side:'left'|'right'='left',
):string|null{
 if(!lines.length||w<=0||h<=0)return null;
 const sorted=lines.slice().sort((a,b)=>a.y-b.y);
 // The staircase edge for each line, clamped inside the element.
 const clamp=(v:number)=>Math.max(0,Math.min(w,v));
 // Vertical padding has to be much smaller than horizontal. Padding both
 // equally made adjacent lines overlap and merge into a single step, which
 // flattens the staircase back into the rectangle it is meant to replace.
 const padY=pad*0.3;
 const steps=sorted.map(l=>({
  top:Math.max(0,Math.min(h,l.y-padY)),
  bottom:Math.max(0,Math.min(h,l.y+l.height+padY)),
  edge:side==='left'?clamp(l.x+l.width+pad):clamp(l.x-pad),
 })).filter(s=>s.bottom>s.top);
 if(!steps.length)return null;
 // Merge lines that overlap vertically: two lines on one baseline are one step,
 // and the wider of the two sets the edge.
 const merged:typeof steps=[];
 for(const s of steps){
  const last=merged[merged.length-1];
  if(last&&s.top<=last.bottom){
   last.bottom=Math.max(last.bottom,s.bottom);
   last.edge=side==='left'?Math.max(last.edge,s.edge):Math.min(last.edge,s.edge);
  }else merged.push({...s});
 }
 const deepest=side==='left'?Math.max(...merged.map(s=>s.edge)):Math.min(...merged.map(s=>s.edge));
 if(side==='left'?deepest<=0:deepest>=w)return null;   // copy never reaches the photo
 const p:string[]=[];
 const to=(x:number,y:number)=>p.push(`L ${Math.round(x*100)/100} ${Math.round(y*100)/100}`);
 if(side==='left'){
  p.push(`M ${w} 0`);to(w,h);
  // Up the near edge, then the staircase from the bottom line to the top one.
  to(merged[merged.length-1].edge,h);
  for(let i=merged.length-1;i>=0;i--){
   const s=merged[i];
   to(s.edge,s.bottom);to(s.edge,s.top);
   const next=i>0?merged[i-1].edge:0;
   to(next,s.top);
  }
  to(0,0);
 }else{
  p.push('M 0 0');to(0,h);
  to(merged[merged.length-1].edge,h);
  for(let i=merged.length-1;i>=0;i--){
   const s=merged[i];
   to(s.edge,s.bottom);to(s.edge,s.top);
   const next=i>0?merged[i-1].edge:w;
   to(next,s.top);
  }
  to(w,0);
 }
 p.push('Z');
 return p.join(' ');
}
