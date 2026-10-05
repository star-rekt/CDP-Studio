/**
 * build-compact.js — GT, CB and PLP/PDP badging, desktop and mobile.
 * Requires build-core.js pasted first.
 *
 * These are bands: short frames with no vertical room. The CTA is right-aligned and the copy
 * block is optically centred, and reconcile() separates horizontally below 400px tall.
 *
 * SPEC: id, width, height, capRatio, surface (cream|ink|accent|photo), accent (orange|green),
 *       lockup (A|B), grain, photo (none|panel|full), pursuit (componentKey), cropZoom,
 *       subjectSide (left|right), withCode (false for badging), cta (false for badging/mobile)
 */
async function buildCompact(page,store,spec,x,y){
 const W=spec.width,H=spec.height;
 const f=figma.createFrame();page.appendChild(f);f.name=spec.id;
 f.resize(W,H);f.x=x;f.y=y;f.clipsContent=false;
 const part=k=>{const n=store[k].clone();f.appendChild(n);n.x=0;n.y=0;return n;};
 const surf=spec.surface==='accent'?(spec.accent==='green'?C.green:C.orange)
  :spec.surface==='ink'?C.ink:C.cream;
 f.fills=[{type:'SOLID',color:surf}];
 const m=Math.max(16,Math.round(W*0.033));
 let copyX=m;
 if(spec.photo==='panel'){
  const pw=Math.round(W*0.30);
  await photo(f,0,0,pw,H,spec.pursuit,0.5,0.45,spec.cropZoom||1,'Panel photo',0);
  copyX=pw+m;
 }else if(spec.photo==='full'){
  await photo(f,0,0,W,H,spec.pursuit,spec.subjectSide==='left'?0.70:0.32,0.46,spec.cropZoom||1.2,'Photography',0);
  scrim(f,spec.subjectSide==='left'?'right':'left',0.15);
  if(spec.subjectSide==='left')copyX=Math.round(W*0.46);
 }
 const onDark=spec.surface!=='cream'||spec.photo==='full';
 const type=onDark?C.white:C.ink;
 const plate=spec.surface==='accent'?C.ink:(spec.accent==='green'?C.green:C.orange);
 const cap=Math.round(H*spec.capRatio);
 lockup(f,part,spec.lockup,copyX+(spec.lockup==='A'?Math.round(cap*0.36):0),
   Math.round(H*0.16),cap,type,plate,spec.grain,spec.withCode);
 if(spec.cta!==false){
  const ccap=Math.round(cap*0.34);
  const b=cta(f,part,ccap,0,0,spec.surface==='accent'?C.cream:(spec.accent==='green'?C.green:C.orange),
    spec.surface==='accent'?C.ink:C.cream);
  const cur=rel(f,b.btn);
  const dx=(W-m-cur.w)-cur.x, dy=Math.round((H-cur.h)/2)-cur.y;
  b.btn.x+=dx;b.btn.y+=dy;b.label.x+=dx;b.label.y+=dy;
 }
 // optically centre the copy block; the CTA is already centred independently
 const grpNodes=f.children.filter(n=>!ART.test(n.name)&&n.name!=='CTA'&&n.name!=='part/shop');
 let y0=Infinity,y1=-Infinity;const fb=f.absoluteBoundingBox;
 for(const n of grpNodes){const b=ink(n);if(!b)continue;y0=Math.min(y0,b.y);y1=Math.max(y1,b.y+b.height);}
 if(isFinite(y0)){const dy=(fb.y+(H-(y1-y0))/2)-y0;for(const n of grpNodes)n.y+=dy;}
 f.setSharedPluginData('sacCampaign','choice',JSON.stringify(spec));
 return f;}

/* runner:
const page=figma.createPage(); page.name='SAC · <CAMPAIGN> · compact';
const {store,missing}=await harvest(page);
let cx=0,cy=0,rowH=0;
for(const s of SPECS){const f=await buildCompact(page,store,s,cx,cy);reconcile(f);
 cx+=s.width+80;rowH=Math.max(rowH,s.height); if(cx>3200){cx=0;cy+=rowH+120;rowH=0;}}
return {audit:auditAll(page),missingWords:missing};
*/
