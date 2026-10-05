/**
 * build-hero.js — 1440x920 heroes. Requires build-core.js pasted first.
 *
 * SPEC: id, archetype (collage|full-bleed|flat-field), lockup (A|B), capRatio,
 *       surface (cream|ink|accent|photo), accent (orange|green), grain, tiles, cropZoom,
 *       subjectSide (left|right), pursuits [componentKey,...], width, height
 *
 * Archetypes: collage, full-bleed, band, saturated-field, flat-field.
 */
async function buildHero(page,store,spec,x,y){
 const W=spec.width||1440,H=spec.height||920;
 const f=figma.createFrame();page.appendChild(f);f.name=spec.id;
 f.resize(W,H);f.x=x;f.y=y;f.clipsContent=false;
 const part=k=>{const n=store[k].clone();f.appendChild(n);n.x=0;n.y=0;return n;};
 const surf=spec.surface==='accent'?(spec.accent==='green'?C.green:C.orange)
   :spec.surface==='ink'?C.ink:C.cream;
 f.fills=[{type:'SOLID',color:surf}];
 const onPhoto=spec.archetype==='full-bleed';   // scrim is dark; ink type vanishes on it
 const type=(spec.surface==='cream'&&!onPhoto)?C.ink:C.white;
 const plate=spec.surface==='accent'?C.ink:(spec.accent==='green'?C.green:C.orange);
 const cap=Math.round(H*spec.capRatio);
 let copyX=48;
 if(spec.archetype==='collage'){
  const gw=Math.round(W*0.39),gap=16,th=(H-gap*(spec.tiles-1))/spec.tiles;
  for(let i=0;i<spec.tiles;i++)
   await photo(f,W-gw,i*(th+gap),gw,th,spec.pursuits[i%spec.pursuits.length],0.5,0.45,spec.cropZoom,'Collage tile '+(i+1),10);
 }else if(spec.archetype==='band'){
  await photo(f,0,Math.round(H*0.54),W,Math.round(H*0.46),spec.pursuits[0],0.5,0.5,spec.cropZoom,'Band photography',0);
 }else if(spec.archetype==='saturated-field'){
  await photo(f,Math.round(W*0.60),0,Math.round(W*0.40),H,spec.pursuits[0],0.5,0.45,spec.cropZoom,'Panel photography',0);
 }else if(spec.archetype==='full-bleed'){
  const subjLeft=spec.subjectSide==='left';
  await photo(f,0,0,W,H,spec.pursuits[0],subjLeft?0.72:0.28,0.46,spec.cropZoom,'Full-bleed photography',0);
  scrim(f,subjLeft?'right':'left',0.05);
  copyX=subjLeft?Math.round(W*0.50):48;
 }
 const topY=spec.archetype==='band'?Math.round(H*0.10):Math.round(H*0.21);
 const L=lockup(f,part,spec.lockup,copyX+(spec.lockup==='A'?Math.round(cap*0.34):0),topY,cap,type,plate,spec.grain);
 const u=sH(part('urgency'),Math.round(cap*0.14));at(f,u,L.left,topY-Math.round(cap*0.32));
 u.fills=[{type:'SOLID',color:(spec.surface==='cream'&&!onPhoto)?(spec.accent==='green'?C.green:C.orange):C.cream}];
 cta(f,part,Math.round(cap*0.20),L.left,L.bottom+Math.round(cap*0.30),
  spec.surface==='accent'?C.cream:(spec.accent==='green'?C.green:C.orange),
  spec.surface==='accent'?C.ink:C.cream);
 f.setSharedPluginData('sacCampaign','choice',JSON.stringify(spec));
 return f;}

function reconcile(f,margin){const fb=f.absoluteBoundingBox,m=margin||48;
 const mv=f.children.filter(n=>!ART.test(n.name));
 const compact=f.height<400;
 const clamp=()=>{for(const n of mv){const b=ink(n);if(!b)continue;let dx=0,dy=0;
  if(b.x-fb.x<m)dx=m-(b.x-fb.x);else if((b.x+b.width)-fb.x>f.width-m)dx=(f.width-m)-((b.x+b.width)-fb.x);
  if(b.y-fb.y<m*0.4)dy=m*0.4-(b.y-fb.y);else if((b.y+b.height)-fb.y>f.height-m*0.4)dy=(f.height-m*0.4)-((b.y+b.height)-fb.y);
  if(dx||dy){n.x+=dx;n.y+=dy;}}};
 const groupOf=n=>[n].concat(mv.filter(x=>x!==n&&expected(n.name,x.name)));
 clamp();
 for(let p=0;p<5;p++){let moved=false;
  for(let i=0;i<mv.length;i++)for(let j=i+1;j<mv.length;j++){const A=mv[i],B=mv[j];
   if(expected(A.name,B.name))continue;const a=ink(A),b=ink(B);if(!a||!b)continue;
   if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)<=3)continue;
   if(Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)<=3)continue;
   if(compact){const right=a.x>b.x?A:B,left=right===A?B:A,lb=ink(left);
    const dx=(lb.x+lb.width+m*0.5)-ink(right).x;for(const n of groupOf(right))n.x+=dx;}
   else{const lower=a.y>b.y?A:B,upper=lower===A?B:A,ub=ink(upper);
    const dy=(ub.y+ub.height+m*0.35)-ink(lower).y;for(const n of groupOf(lower))n.y+=dy;}
   moved=true;}
  clamp();if(!moved)break;}}

/** Run before reporting. A non-empty result means the build is not finished. */
function auditHeroes(page){const out={overflow:[],collisions:[],skew:[]};
 for(const f of page.children){if(f.type!=='FRAME'||/PARTS/.test(f.name))continue;
  f.clipsContent=false;
  const fb=f.absoluteBoundingBox,mv=f.children.filter(n=>!ART.test(n.name));
  for(const n of mv){const b=ink(n);if(!b)continue;
   const o=Math.max(0,fb.x-b.x)+Math.max(0,(b.x+b.width)-(fb.x+fb.width))
         +Math.max(0,fb.y-b.y)+Math.max(0,(b.y+b.height)-(fb.y+fb.height));
   if(o>2)out.overflow.push(f.name+'::'+n.name+' '+Math.round(o));}
  for(let i=0;i<mv.length;i++)for(let j=i+1;j<mv.length;j++){
   if(expected(mv[i].name,mv[j].name))continue;
   const a=ink(mv[i]),b=ink(mv[j]);if(!a||!b)continue;
   if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>3&&
      Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>3)
    out.collisions.push(f.name+'::'+mv[i].name+' x '+mv[j].name);}
  for(const n of f.findAll(x=>'fills' in x&&Array.isArray(x.fills))){
   const p=n.fills.find(q=>q.type==='IMAGE'&&q.scaleMode==='CROP'&&q.imageTransform);if(!p)continue;
   if(Math.abs(p.imageTransform[0][0]-p.imageTransform[1][1])<0.001&&Math.abs(n.width/n.height-1)>0.05)
    out.skew.push(f.name+'::'+n.name);}
  f.clipsContent=true;}
 return out;}

/* runner:
const page=figma.createPage(); page.name='SAC · <CAMPAIGN> · heroes';
const {store,missing}=await harvest(page);
const ids=[];
for(let i=0;i<SPECS.length;i++){const f=await buildHero(page,store,SPECS[i],i*1560,0);reconcile(f);ids.push(f.id);}
return {built:ids,missingWords:missing,audit:auditAll(page)};
*/
