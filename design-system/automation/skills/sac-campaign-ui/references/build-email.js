/**
 * build-email.js — email heroes and the repeating modules. Requires build-core.js.
 *
 * Email is a stacked document, not a framed composition: modules sit under the hero at a
 * common 1200 width. Treatment escalates with phase, per the grammar's phaseEscalation.
 *
 * HERO SPEC: id, phase, archetype (photo-left|full-bleed|band|saturated), lockup, capRatio,
 *            surface, accent, grain, pursuit(s), cropZoom, subjectSide
 * MODULE SPEC: id, kind (category|brand|recs), tiles, labels [partKey,...], pursuits [key,...]
 */
const EMAIL_W=1200, EMAIL_HERO_H=826;

async function buildEmailHero(page,store,spec,x,y){
 const W=EMAIL_W,H=spec.height||EMAIL_HERO_H;
 const f=figma.createFrame();page.appendChild(f);f.name=spec.id;
 f.resize(W,H);f.x=x;f.y=y;f.clipsContent=false;
 const part=k=>{const n=store[k].clone();f.appendChild(n);n.x=0;n.y=0;return n;};
 const surf=spec.surface==='accent'?(spec.accent==='green'?C.green:C.orange)
  :spec.surface==='ink'?C.ink:C.cream;
 f.fills=[{type:'SOLID',color:surf}];
 let copyX=90;
 if(spec.archetype==='photo-left'){
  await photo(f,0,0,Math.round(W*0.43),H,spec.pursuit,0.5,0.40,spec.cropZoom||1.15,'Photography',0);
  copyX=Math.round(W*0.43)+70;
 }else if(spec.archetype==='full-bleed'){
  await photo(f,0,0,W,H,spec.pursuit,spec.subjectSide==='left'?0.70:0.30,0.46,spec.cropZoom||1.4,'Photography',0);
  scrim(f,spec.subjectSide==='left'?'right':'left',0.08);
  copyX=spec.subjectSide==='left'?Math.round(W*0.50):90;
 }else if(spec.archetype==='band'){
  await photo(f,0,Math.round(H*0.66),W,Math.round(H*0.34),spec.pursuit,0.5,0.5,spec.cropZoom||1,'Photography',0);
 }else if(spec.archetype==='saturated'){
  await photo(f,Math.round(W*0.62),0,Math.round(W*0.38),H,spec.pursuit,0.5,0.45,spec.cropZoom||1.3,'Photography',0);
 }
 const onDark=spec.surface!=='cream'||spec.archetype==='full-bleed';
 const type=onDark?C.white:C.ink;
 const plate=spec.surface==='accent'?C.ink:(spec.accent==='green'?C.green:C.orange);
 const cap=Math.round(H*spec.capRatio);
 const topY=Math.round(H*0.22);
 const L=lockup(f,part,spec.lockup,copyX+(spec.lockup==='A'?Math.round(cap*0.36):0),topY,cap,type,plate,spec.grain,true);
 const u=sH(part('urgency'),Math.round(cap*0.15));at(f,u,L.left,topY-Math.round(cap*0.33));
 u.fills=[{type:'SOLID',color:spec.surface==='cream'?(spec.accent==='green'?C.green:C.orange):C.cream}];
 cta(f,part,Math.round(cap*0.22),L.left,L.bottom+Math.round(cap*0.30),
  spec.surface==='accent'?C.cream:(spec.accent==='green'?C.green:C.orange),
  spec.surface==='accent'?C.ink:C.cream);
 // centre the copy column in the region the imagery leaves free
 const limit=spec.archetype==='band'?Math.round(H*0.66):H;
 const mv=f.children.filter(n=>!ART.test(n.name));
 let y0=Infinity,y1=-Infinity;const fb=f.absoluteBoundingBox;
 for(const n of mv){const b=ink(n);if(!b)continue;y0=Math.min(y0,b.y);y1=Math.max(y1,b.y+b.height);}
 if(isFinite(y0)){const dy=(fb.y+((limit)-(y1-y0))/2)-y0;for(const n of mv)n.y+=dy;}
 f.setSharedPluginData('sacCampaign','choice',JSON.stringify(spec));
 return f;}

/** Category / brand / product-rec strips. Brand logos and SKU imagery do not exist, so those
 *  tiles carry a dashed accent plate at the real footprint — never a grey box. */
async function buildEmailModule(page,store,spec,x,y){
 const W=EMAIL_W,cols=spec.tiles||4;
 const gap=20,pad=80,cw=(W-pad*2-gap*(cols-1))/cols;
 const th=spec.kind==='category'?Math.round(cw*1.28):Math.round(cw*1.05);
 const H=140+th+60;
 const f=figma.createFrame();page.appendChild(f);f.name=spec.id;
 f.resize(W,H);f.x=x;f.y=y;f.clipsContent=false;
 f.fills=[{type:'SOLID',color:C.cream}];
 const part=k=>{const n=store[k].clone();f.appendChild(n);n.x=0;n.y=0;return n;};
 for(let i=0;i<cols;i++){
  const tx=pad+i*(cw+gap);
  if(spec.kind==='brand'){
   const plate=figma.createRectangle();f.appendChild(plate);plate.name='PLACEHOLDER brand logo';
   plate.resize(cw,th);plate.x=tx;plate.y=120;plate.cornerRadius=10;
   plate.fills=[{type:'SOLID',color:C.cream}];
   plate.strokes=[{type:'SOLID',color:C.orange}];plate.strokeWeight=2;plate.dashPattern=[8,6];
   continue;}
  const key=spec.pursuits[i%spec.pursuits.length];
  await photo(f,tx,120,cw,th,key,0.5,0.42,1.0,(spec.kind==='recs'?'Product image':'Category image'),10);
  if(spec.kind==='category'){
   const s=scrim(f,'up',0);s.resize(cw,Math.round(th*0.45));s.x=tx;s.y=120+th-Math.round(th*0.45);
   s.cornerRadius=10;
   const l=sH(part('urgency'),13);at(f,l,tx+14,120+th-30);l.fills=[{type:'SOLID',color:C.cream}];
   l.name='Category label (PLACEHOLDER copy)';}
 }
 const head=sH(part('urgency'),19);at(f,head,pad,54);head.fills=[{type:'SOLID',color:C.ink}];
 head.name='Module heading (PLACEHOLDER copy)';
 f.setSharedPluginData('sacCampaign','choice',JSON.stringify(spec));
 return f;}
