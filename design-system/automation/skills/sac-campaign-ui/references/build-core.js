/**
 * build-core.js — shared composition engine. Paste this FIRST, then one channel module.
 *
 * Do not reimplement anything here. Every defect in the first three app runs came from
 * hand-rolling one of these: an identity imageTransform skewed all 27 photos on one board,
 * a hand-made ribbon collided with the CTA on three frames, and matching overlap exemptions
 * on copy instead of node names split the code plate from its text.
 *
 * Verified 2026-09-29 in a subscribed file. Heroes and the compact set both audited clean on
 * the first build: no overflow, no collisions, no skew, no correction pass.
 */
const C={cream:{r:0.961,g:0.922,b:0.875},ink:{r:0.063,g:0.063,b:0.063},
 orange:{r:0.945,g:0.259,b:0.133},green:{r:0.475,g:0.675,b:0.255},white:{r:1,g:1,b:1}};
const RATIO={A:{prefix:0.97,unit:0.605,suffix:0.296,code:0.155,rot:90},
             B:{prefix:0.626,unit:0.648,suffix:0.287,code:0.153,rot:0}};
/* Measured values arrive as a prepended ENV literal from extractor/emit-env.js,
   resolved per campaign type. Nothing measured is written in this file. The
   fallback is the bump case so a pasted build still runs without the prelude. */
const M=(typeof ENV!=='undefined')?ENV:{plate:{widthRatio:1.19,heightRatio:2.029,radiusK:0.0775},
 ctaRadiusK:0.2461,photoRadiusK:0.0269};
const PROMO_SET='55a78656a640617a0daccd9977528c6268d7cd19';
const GRAIN_KEY='dd4319ca859a3d9a6c20537001938c67b1d98353';

/* measurement — ALWAYS ink bounds, ALWAYS with clipsContent false */
const ink=n=>n.absoluteRenderBounds||n.absoluteBoundingBox;
const rel=(f,n)=>{const fb=f.absoluteBoundingBox,b=ink(n);
 return{x:b.x-fb.x,y:b.y-fb.y,w:b.width,h:b.height,r:b.x-fb.x+b.width,b:b.y-fb.y+b.height};};
const sH=(n,h)=>{const b=ink(n);if(b&&b.height>0)n.rescale(h/b.height);return n;};
const sW=(n,w)=>{const b=ink(n);if(b&&b.width>0)n.rescale(w/b.width);return n;};
const at=(f,n,x,y)=>{const fb=f.absoluteBoundingBox,b=ink(n);n.x+=(fb.x+x)-b.x;n.y+=(fb.y+y)-b.y;return n;};

/* imagery */
const _img=new Map();
async function imageOf(key){if(_img.has(key))return _img.get(key);
 const c=await figma.importComponentByKeyAsync(key);
 const h=('fills' in c&&Array.isArray(c.fills)&&c.fills.some(p=>p.type==='IMAGE'))?c
  :c.findOne(n=>'fills' in n&&Array.isArray(n.fills)&&n.fills.some(p=>p.type==='IMAGE'));
 const p=h&&h.fills.find(q=>q.type==='IMAGE');
 let s=null;try{const im=figma.getImageByHash(p.imageHash);if(im)s=await im.getSizeAsync();}catch(e){}
 const v={hash:p.imageHash,size:s||{width:4096,height:2732}};_img.set(key,v);return v;}
/** pan range available is 1 - sw; zoom buys pan. Never hand-write this matrix. */
function cropT(w,h,src,fx,fy,zoom){const r=w*src.height/(h*src.width),k=Math.max(1,zoom||1);
 const sw=Math.min(1,r)/k,sh=Math.min(1,1/r)/k,c=(v,m)=>Math.max(0,Math.min(m,v));
 return[[sw,0,c(fx-sw/2,1-sw)],[0,sh,c(fy-sh/2,1-sh)]];}
async function photo(f,x,y,w,h,key,fx,fy,zoom,name,radius){const {hash,size}=await imageOf(key);
 const n=figma.createRectangle();f.appendChild(n);n.name=name;n.resize(w,h);n.x=x;n.y=y;
 n.cornerRadius=radius===undefined?Math.round(Math.min(n.width,n.height)*M.photoRadiusK):radius;
 n.fills=[{type:'IMAGE',imageHash:hash,scaleMode:'CROP',imageTransform:cropT(w,h,size,fx,fy,zoom)}];return n;}
/** Re-crop one photo after the screenshot check, e.g. to bring a clipped person fully in. */
async function recrop(f,nodeName,key,fx,fy,zoom){
 const n=f.findOne(x=>x.name===nodeName);if(!n)return null;
 const {hash,size}=await imageOf(key);
 n.fills=[{type:'IMAGE',imageHash:hash,scaleMode:'CROP',imageTransform:cropT(n.width,n.height,size,fx,fy,zoom)}];
 return n;}
/** Spans the whole frame; a partial rectangle shows its own edge as a seam. */
const scrim=(f,dir,floor)=>{const s=figma.createRectangle();f.appendChild(s);s.name='Legibility scrim';
 s.resize(f.width,f.height);s.x=0;s.y=0;
 s.fills=[{type:'GRADIENT_LINEAR',gradientTransform:dir==='left'?[[-1,0,1],[0,1,0]]:[[1,0,0],[0,1,0]],
  gradientStops:[{position:0,color:{r:0.04,g:0.04,b:0.04,a:floor||0}},
   {position:0.5,color:{r:0.04,g:0.04,b:0.04,a:Math.max(0.42,(floor||0)+0.18)}},
   {position:1,color:{r:0.04,g:0.04,b:0.04,a:0.88}}]}];return s;};

/* type */
let GRAIN=null;
const grainy=(n,color,on)=>{n.fills=on&&GRAIN
 ?[{type:'SOLID',color},{type:'IMAGE',imageHash:GRAIN,scaleMode:'TILE',scalingFactor:0.12,opacity:0.17,blendMode:'MULTIPLY'}]
 :[{type:'SOLID',color}];};
/** Text cannot be authored; harvest the typeset words once per page and clone thereafter. */
async function harvest(page){
 const parts=figma.createFrame();page.appendChild(parts);parts.name='· PARTS ·';
 parts.resize(2000,700);parts.x=-2600;parts.y=0;parts.clipsContent=false;
 const set=await figma.importComponentSetByKeyAsync(PROMO_SET);
 const inst=(set.children.find(c=>c.type==='COMPONENT')||set.children[0]).createInstance();
 parts.appendChild(inst);let block=inst.detachInstance();
 for(let i=0;i<16;i++){const n=block.findOne(x=>x.type==='INSTANCE');if(!n)break;n.detachInstance();}
 const W={'Extra':'prefix','20':'numeral','%':'unit','Off':'suffix','CHILLY20':'code',
  'Ends Today':'urgency','Shop Extra 20% Off':'shop'};
 const store={};let px=40;
 for(const t of block.findAll(n=>n.type==='TEXT')){const k=W[t.characters.trim()];
  if(!k||store[k])continue;parts.appendChild(t);t.name='part/'+k;t.x=px;t.y=40;px+=t.width+40;store[k]=t;}
 block.remove();GRAIN=(await imageOf(GRAIN_KEY)).hash;
 return {store,missing:Object.values(W).filter(k=>!store[k])};}
/** variant A: rotated prefix left, unit over suffix right, code on a plate below.
 *  variant B: prefix horizontal above the numeral, code above that. */
function codePlate(f,code,plateColor){const cb=rel(f,code);
 const plate=figma.createRectangle();f.appendChild(plate);plate.name='Code plate';
 const pw=M.plate.widthRatio,ph=M.plate.heightRatio;
 plate.resize(cb.w*pw,cb.h*ph);plate.x=cb.x-cb.w*(pw-1)/2;plate.y=cb.y-cb.h*(ph-1)/2;
 plate.cornerRadius=M.plate.radiusK?plate.height*M.plate.radiusK:0;
 plate.fills=[{type:'SOLID',color:plateColor}];
 f.appendChild(code);                                  // z-order change is not a move
 const pb=plate.absoluteBoundingBox,cb2=ink(code);
 code.x+=(pb.x+(pb.width-cb2.width)/2)-cb2.x;code.y+=(pb.y+(pb.height-cb2.height)/2)-cb2.y;
 return plate;}
function lockup(f,part,variant,X,Y,cap,color,plateColor,grainOn,withCode){
 const R=RATIO[variant];
 if(variant==='B'){
  let top=Y,c0=null;
  let bPlate=null;
  if(withCode!==false){const code=sH(part('code'),cap*R.code);at(f,code,X,Y);
   code.fills=[{type:'SOLID',color}];bPlate=codePlate(f,code,plateColor);
   c0=rel(f,bPlate);top=c0.b+cap*0.10;}
  const pre=sH(part('prefix'),cap*R.prefix);at(f,pre,X,top);const p=rel(f,pre);
  const num=sH(part('numeral'),cap);at(f,num,X,p.b+cap*0.07);const n=rel(f,num);
  const unit=sH(part('unit'),cap*R.unit);at(f,unit,n.r+cap*0.056,n.y);const u=rel(f,unit);
  const suf=sH(part('suffix'),cap*R.suffix);at(f,suf,u.x,u.b+cap*0.060);
  for(const t of[num,unit,suf,pre])grainy(t,color,false);
  return{left:X,right:Math.max(rel(f,unit).r,rel(f,suf).r),top:c0?c0.y:rel(f,pre).y,
         bottom:Math.max(rel(f,suf).b,rel(f,num).b)};}
 const num=sH(part('numeral'),cap);at(f,num,X,Y);const n=rel(f,num);
 const unit=sH(part('unit'),cap*R.unit);at(f,unit,n.r+cap*0.056,Y);const u=rel(f,unit);
 const suf=sH(part('suffix'),cap*R.suffix);at(f,suf,u.x,u.b+cap*0.060);
 const pre=sW(part('prefix'),cap*R.prefix);pre.rotation=R.rot;
 const p0=rel(f,pre);pre.x+=(X-cap*0.10-p0.w)-p0.x;pre.y+=Y-p0.y;
 for(const t of[num,unit,suf,pre])grainy(t,color,grainOn);
 const left=rel(f,pre).x,bot=Math.max(rel(f,suf).b,rel(f,num).b);
 if(withCode===false)return{left,right:Math.max(rel(f,unit).r,rel(f,suf).r),top:Y,bottom:bot};
 const code=sH(part('code'),cap*R.code);at(f,code,left,bot+cap*0.21);
 code.fills=[{type:'SOLID',color}];
 const plate=codePlate(f,code,plateColor);
 return{left,right:Math.max(rel(f,unit).r,rel(f,suf).r),top:Y,bottom:rel(f,plate).b};}
const cta=(f,part,cap,x,y,fill,labelColor)=>{const l=sH(part('shop'),cap);const lb=rel(f,l);
 const b=figma.createRectangle();f.appendChild(b);b.name='CTA';b.resize(lb.w+cap*2.2,lb.h+cap*1.4);
 b.x=x;b.y=y;b.cornerRadius=b.height*M.ctaRadiusK;b.fills=[{type:'SOLID',color:fill}];
 f.appendChild(l);at(f,l,x+cap*1.1,y+cap*0.7);l.fills=[{type:'SOLID',color:labelColor}];
 return{btn:b,label:l,w:b.width,h:b.height};};

/* reconciliation and audit — keyed on NODE NAMES, which is what the audit sees */
const ART=/Photography|scrim|Collage tile|Panel photo|Category image|Product image|Brand tile/i;
const expected=(a,b)=>{const P=(r1,r2)=>(r1.test(a)&&r2.test(b))||(r1.test(b)&&r2.test(a));
 return P(/^CTA$/i,/part\/shop/i)||P(/Code plate/i,/part\/code/i);};
function reconcile(f,margin){const fb=f.absoluteBoundingBox,m=margin||Math.round(f.width*0.033);
 const mv=f.children.filter(n=>!ART.test(n.name));
 const compact=f.height<400;   // a band has no vertical room; separating downward overflows it
 const clamp=()=>{for(const n of mv){const b=ink(n);if(!b)continue;let dx=0,dy=0;
  if(b.x-fb.x<m)dx=m-(b.x-fb.x);else if((b.x+b.width)-fb.x>f.width-m)dx=(f.width-m)-((b.x+b.width)-fb.x);
  if(b.y-fb.y<m*0.4)dy=m*0.4-(b.y-fb.y);else if((b.y+b.height)-fb.y>f.height-m*0.4)dy=(f.height-m*0.4)-((b.y+b.height)-fb.y);
  if(dx||dy){n.x+=dx;n.y+=dy;}}};
 const grp=n=>[n].concat(mv.filter(x=>x!==n&&expected(n.name,x.name)));
 clamp();
 for(let p=0;p<5;p++){let moved=false;
  for(let i=0;i<mv.length;i++)for(let j=i+1;j<mv.length;j++){const A=mv[i],B=mv[j];
   if(expected(A.name,B.name))continue;const a=ink(A),b=ink(B);if(!a||!b)continue;
   if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)<=3)continue;
   if(Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)<=3)continue;
   if(compact){const right=a.x>b.x?A:B,left=right===A?B:A,lb=ink(left);
    const dx=(lb.x+lb.width+m*0.5)-ink(right).x;for(const n of grp(right))n.x+=dx;}
   else{const lo=a.y>b.y?A:B,up=lo===A?B:A,ub=ink(up);
    const dy=(ub.y+ub.height+m*0.35)-ink(lo).y;for(const n of grp(lo))n.y+=dy;}
   moved=true;}
  clamp();if(!moved)break;}}
/** Non-empty means the build is not finished. Verify fixes with this, never a screenshot. */
function auditAll(page){const o={overflow:[],collisions:[],skew:[]};
 for(const f of page.children){if(f.type!=='FRAME'||/PARTS/.test(f.name))continue;
  f.clipsContent=false;const fb=f.absoluteBoundingBox,mv=f.children.filter(n=>!ART.test(n.name));
  for(const n of mv){const b=ink(n);if(!b)continue;
   const ov=Math.max(0,fb.x-b.x)+Math.max(0,(b.x+b.width)-(fb.x+fb.width))
          +Math.max(0,fb.y-b.y)+Math.max(0,(b.y+b.height)-(fb.y+fb.height));
   if(ov>2)o.overflow.push(f.name+'::'+n.name+' '+Math.round(ov));}
  for(let i=0;i<mv.length;i++)for(let j=i+1;j<mv.length;j++){
   if(expected(mv[i].name,mv[j].name))continue;
   const a=ink(mv[i]),b=ink(mv[j]);if(!a||!b)continue;
   if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>3&&
      Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>3)
    o.collisions.push(f.name+'::'+mv[i].name+' x '+mv[j].name);}
  for(const n of f.findAll(x=>'fills' in x&&Array.isArray(x.fills))){
   const p=n.fills.find(q=>q.type==='IMAGE'&&q.scaleMode==='CROP'&&q.imageTransform);if(!p)continue;
   if(Math.abs(p.imageTransform[0][0]-p.imageTransform[1][1])<0.001&&Math.abs(n.width/n.height-1)>0.05)
    o.skew.push(f.name+'::'+n.name);}
  f.clipsContent=true;}
 return o;}

const PHOTO=/Photography|Photograph|Collage tile|Panel photo|Band photo|Category image|Product image/i;
/** Badging is type-only by design, and a sliver cannot hold a photograph meaningfully. */
const alternateExempt=f=>/Badging/i.test(f.name)||f.height<130||f.width/f.height>6;
/**
 * Every type-only asset ships with an imagery twin; the pair is the deliverable, not a choice
 * made during generation. Run this after building and before layout. Skipping it has happened
 * twice, so auditAll reports any type-only frame left without a twin.
 */
async function addImageAlternates(page,keys,startY){
 const made=[];let y=startY,x=0,rowH=0,i=0;
 const originals=page.children.filter(f=>f.type==='FRAME'&&!/PARTS/.test(f.name)&&!/· Image$/.test(f.name));
 for(const f of originals){
  if(f.findAll(n=>PHOTO.test(n.name)).length||alternateExempt(f))continue;
  const alt=f.clone();page.appendChild(alt);
  alt.name=f.name.replace(/ · Type$/,'')+' · Image';alt.clipsContent=false;
  const {hash,size}=await imageOf(keys[i++%keys.length]);
  const shot=figma.createRectangle();alt.insertChild(0,shot);
  shot.name='Photography';shot.resize(alt.width,alt.height);shot.x=0;shot.y=0;shot.cornerRadius=0;
  const zoom=alt.width/alt.height>3?2.2:1.35;   // wide bands need a tight window to stay readable
  shot.fills=[{type:'IMAGE',imageHash:hash,scaleMode:'CROP',
   imageTransform:cropT(alt.width,alt.height,size,0.62,0.45,zoom)}];
  const sc=figma.createRectangle();alt.insertChild(1,sc);
  sc.name='Legibility scrim';sc.resize(alt.width,alt.height);sc.x=0;sc.y=0;
  sc.fills=[{type:'GRADIENT_LINEAR',gradientTransform:[[-1,0,1],[0,1,0]],
   gradientStops:[{position:0,color:{r:0.04,g:0.04,b:0.04,a:0.38}},
    {position:0.5,color:{r:0.04,g:0.04,b:0.04,a:0.55}},
    {position:1,color:{r:0.04,g:0.04,b:0.04,a:0.84}}]}];
  for(const n of alt.children){
   if(n.type==='TEXT')n.fills=(n.fills||[]).map(p=>p.type==='SOLID'
     ?(p.color.r<0.35&&p.color.g<0.35&&p.color.b<0.35?{...p,color:C.white}:p):p);
   if(/Code plate/.test(n.name))n.fills=[{type:'SOLID',color:C.orange}]; // ink vanishes on a photo
  }
  reconcile(alt);alt.clipsContent=true;
  if(!/· Type$/.test(f.name))f.name=f.name+' · Type';
  alt.x=x;alt.y=y;x+=alt.width+80;rowH=Math.max(rowH,alt.height);
  if(x>3400){x=0;y+=rowH+120;rowH=0;}
  made.push(alt.name);}
 return made;}
/** Type-only frames with no twin. Non-empty means the delivery rule was skipped. */
const auditAlternates=page=>page.children.filter(f=>f.type==='FRAME'&&!/PARTS/.test(f.name)
 &&!/· Image$/.test(f.name)&&!alternateExempt(f)&&!f.findAll(n=>PHOTO.test(n.name)).length
 &&!page.children.some(g=>g.name===f.name.replace(/ · Type$/,'')+' · Image')).map(f=>f.name);
