/**
 * build-social.js — paid social 1x1, 4x5, 9x16. Requires build-core.js.
 *
 * Two rules that are not negotiable here: paid social carries NO CTA (observed in every
 * reviewed reference), and every meaning-carrying element sits inside the Meta safe rectangle.
 * A breach is invisible on canvas and only shows in the feed, so auditSafeZones() must pass.
 *
 * SPEC: id, format (1x1|4x5|9x16), archetype (flat-field|full-bleed), lockup (A|B), capRatio,
 *       surface (accent|ink|photo), accent (orange|green), grain, pursuit, cropZoom, subjectSide
 */
const SOCIAL={'1x1':{w:1080,h:1080,top:80,bottom:80},
              '4x5':{w:1080,h:1350,top:80,bottom:80,criticalSquare:true},
              '9x16':{w:1080,h:1920,top:270,bottom:384}};

async function buildSocial(page,store,spec,x,y){
 const F=SOCIAL[spec.format];
 const f=figma.createFrame();page.appendChild(f);f.name=spec.id;
 f.resize(F.w,F.h);f.x=x;f.y=y;f.clipsContent=false;
 const part=k=>{const n=store[k].clone();f.appendChild(n);n.x=0;n.y=0;return n;};
 const surf=spec.surface==='accent'?(spec.accent==='green'?C.green:C.orange)
  :spec.surface==='ink'?C.ink:C.cream;
 f.fills=[{type:'SOLID',color:surf}];
 if(spec.archetype==='full-bleed'){
  await photo(f,0,0,F.w,F.h,spec.pursuit,spec.subjectSide==='left'?0.68:0.32,0.44,spec.cropZoom||1.2,'Photography',0);
  scrim(f,'up',0.20);
 }
 const type=C.white;
 const plate=spec.surface==='accent'?C.ink:(spec.accent==='green'?C.green:C.orange);
 const cap=Math.round(F.h*spec.capRatio);
 const m=64;
 const L=lockup(f,part,spec.lockup,m+(spec.lockup==='A'?Math.round(cap*0.36):0),
   F.top+Math.round(cap*0.5),cap,type,plate,spec.grain,true);
 const u=sH(part('urgency'),Math.round(cap*0.15));
 at(f,u,L.left,F.top+Math.round(cap*0.5)-Math.round(cap*0.34));
 u.fills=[{type:'SOLID',color:C.cream}];
 // Centre the stack inside the SAFE rectangle, never the frame.
 const fb=f.absoluteBoundingBox;
 const mv=f.children.filter(n=>!ART.test(n.name));
 let y0=Infinity,y1=-Infinity;
 for(const n of mv){const b=ink(n);if(!b)continue;y0=Math.min(y0,b.y);y1=Math.max(y1,b.y+b.height);}
 if(isFinite(y0)){
  const safeTop=F.top, safeBot=F.h-F.bottom;
  const dy=(fb.y+safeTop+((safeBot-safeTop)-(y1-y0))/2)-y0;
  for(const n of mv)n.y+=dy;
 }
 f.setSharedPluginData('sacCampaign','choice',JSON.stringify(spec));
 return f;}

/** Non-empty means an element would be covered by platform chrome in the feed. */
function auditSafeZones(page){
 const bad=[];
 for(const f of page.children){
  if(f.type!=='FRAME')continue;
  const key=f.width===1080?(f.height===1080?'1x1':f.height===1350?'4x5':f.height===1920?'9x16':null):null;
  if(!key)continue;
  const F=SOCIAL[key],fb=f.absoluteBoundingBox;
  f.clipsContent=false;
  for(const n of f.children){
   if(ART.test(n.name))continue;
   const b=ink(n);if(!b)continue;
   const top=b.y-fb.y,bot=(b.y+b.height)-fb.y;
   if(top<F.top||bot>f.height-F.bottom) bad.push(f.name+'::'+n.name+' top='+Math.round(top)+' bot='+Math.round(bot));
   if(F.criticalSquare){const sqTop=(f.height-1080)/2,sqBot=sqTop+1080;
    if(top<sqTop||bot>sqBot) bad.push(f.name+'::'+n.name+' outside centre square (4x5 can crop to 1x1)');}
  }
  f.clipsContent=true;
 }
 return bad;}
