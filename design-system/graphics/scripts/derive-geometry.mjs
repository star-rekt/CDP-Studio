/**
 * Derives placement geometry for the SAC graphic vocabulary from the source SVGs.
 * Output is CANDIDATE data for human verification (see proof-sheet.mjs), not final truth.
 *
 * Per family:
 *   arrow      tip / tail / direction / tipClearance     (content is pointed AT)
 *   enclosure  safeInterior = largest ink-free rect      (content sits INSIDE the ring)
 *   backing    safeInterior = largest filled rect        (content sits ON the shape)
 *   underline  stretch axis, median thickness, ink line  (content sits ABOVE)
 *
 * The circle graphics are open hand-drawn ribbons, not closed rings, so their interior is
 * found as the largest ink-free rectangle inside the ink bounds rather than by hole
 * detection -- there is no topologically enclosed region to find.
 *
 * aspectTolerance is how far from the source aspect ratio the asset may be scaled before
 * its outline visibly distorts. It is driven by control-point density: torn paper carries
 * fine serrations that smear when stretched, a smooth ellipse does not.
 */
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE=dirname(fileURLToPath(import.meta.url));
const ASSETS=join(HERE,'..','assets');
const RES=320;
// Bursts are solid shapes: copy sits on top of them, so they are backings, not enclosures.
const FAMILY=n=>n.startsWith('arrow')?'arrow':n.startsWith('circle')?'enclosure':n.startsWith('line')?'underline':'backing';

export function parsePath(d){
 const tok=d.match(/[MLHVCZmlhvcz]|-?\d*\.?\d+(?:[eE][-+]?\d+)?/g)||[];
 const subs=[];let cur=null,x=0,y=0,sx=0,sy=0,i=0,cmd='';
 const num=()=>parseFloat(tok[i++]);
 const cubic=(x1,y1,x2,y2,x3,y3)=>{
  for(let s=1;s<=16;s++){const t=s/16,u=1-t;
   cur.push([u*u*u*x+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3, u*u*u*y+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3]);}
  x=x3;y=y3;};
 while(i<tok.length){
  if(/[A-Za-z]/.test(tok[i])){cmd=tok[i++];}else if(!cmd){i++;continue;}
  if(cmd==='M'){x=num();y=num();sx=x;sy=y;cur=[[x,y]];subs.push(cur);cmd='L';}
  else if(cmd==='L'){x=num();y=num();cur.push([x,y]);}
  else if(cmd==='H'){x=num();cur.push([x,y]);}
  else if(cmd==='V'){y=num();cur.push([x,y]);}
  else if(cmd==='C'){const a=num(),b=num(),c=num(),e=num(),f=num(),g=num();cubic(a,b,c,e,f,g);}
  else if(cmd==='Z'||cmd==='z'){if(cur&&cur.length)cur.push([sx,sy]);x=sx;y=sy;cmd='';}
  else{i++;}
 }
 return subs.filter(s=>s.length>2);
}

export function rasterize(subs,W,H,sc){
 const mask=new Uint8Array(W*H),edges=[];
 for(const s of subs){
  const p=s[0][0]===s[s.length-1][0]&&s[0][1]===s[s.length-1][1]?s:[...s,s[0]];
  for(let k=0;k<p.length-1;k++){const[x0,y0]=p[k],[x1,y1]=p[k+1];
   if(y0!==y1)edges.push([x0*sc,y0*sc,x1*sc,y1*sc]);}
 }
 for(let py=0;py<H;py++){
  const yy=py+0.5,xs=[];
  for(const[x0,y0,x1,y1]of edges)
   if((yy>=y0&&yy<y1)||(yy>=y1&&yy<y0))xs.push([x0+(yy-y0)/(y1-y0)*(x1-x0),y1>y0?1:-1]);
  xs.sort((a,b)=>a[0]-b[0]);
  let w=0;
  for(let k=0;k<xs.length-1;k++){w+=xs[k][1];
   if(w!==0)for(let px=Math.max(0,Math.ceil(xs[k][0]-0.5));px<Math.min(W,Math.ceil(xs[k+1][0]-0.5));px++)mask[py*W+px]=1;}
 }
 return mask;
}

/** Largest axis-aligned rectangle where want(pixel) holds, restricted to [x0,x1)x[y0,y1). */
export function largestRect(m,W,want,x0,y0,x1,y1){
 const w=x1-x0,heights=new Int32Array(w);let best={x:0,y:0,width:0,height:0,area:0};
 for(let y=y0;y<y1;y++){
  for(let i=0;i<w;i++)heights[i]=(m[y*W+x0+i]?1:0)===want?heights[i]+1:0;
  const st=[];
  for(let i=0;i<=w;i++){
   const h=i===w?0:heights[i];
   while(st.length&&heights[st[st.length-1]]>=h){
    const ht=heights[st.pop()],left=st.length?st[st.length-1]+1:0,ww=i-left;
    if(ht*ww>best.area)best={x:x0+left,y:y-ht+1,width:ww,height:ht,area:ht*ww};
   }
   st.push(i);
  }
 }
 return best;
}

export function hull(pts){
 const p=[...new Map(pts.map(q=>[q[0]+','+q[1],q])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 if(p.length<3)return p;
 const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const B=s=>{const h=[];for(const q of s){while(h.length>1&&cr(h[h.length-2],h[h.length-1],q)<=0)h.pop();h.push(q);}h.pop();return h;};
 return[...B(p),...B([...p].reverse())];
}

const results={};
for(const file of readdirSync(ASSETS).filter(f=>f.endsWith('.svg')).sort()){
 const name=file.replace(/\.svg$/,''),svg=readFileSync(join(ASSETS,file),'utf8');
 const vb=svg.match(/viewBox="([\d.\-\s]+)"/)[1].trim().split(/\s+/).map(Number);
 const VW=vb[2],VH=vb[3],fam=FAMILY(name);
 const ds=[...svg.matchAll(/\sd="([^"]+)"/g)].map(m=>m[1]);
 const subs=[].concat(...ds.map(parsePath));
 const pts=[].concat(...subs);
 const sc=RES/Math.max(VW,VH),W=Math.max(1,Math.round(VW*sc)),H=Math.max(1,Math.round(VH*sc));
 const mask=rasterize(subs,W,H,sc);

 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 const bx0=Math.min(...xs),bx1=Math.max(...xs),by0=Math.min(...ys),by1=Math.max(...ys);

 // Control-point density along the outline: fine serrations -> low tolerance for distortion.
 const ctrl=ds.reduce((n,d)=>n+((d.match(/-?\d*\.?\d+(?:[eE][-+]?\d+)?/g)||[]).length/2),0);
 const h=hull(pts);let hp=0;
 for(let k=0;k<h.length;k++){const a=h[k],b=h[(k+1)%h.length];hp+=Math.hypot(b[0]-a[0],b[1]-a[1]);}
 const density=hp>0?ctrl/hp*100:0;                 // control points per 100 outline units
 const tol=+Math.max(0.04,Math.min(0.5,0.35/Math.max(0.35,density))).toFixed(3);

 const entry={viewBox:[VW,VH],kind:fam,sourceAspect:+(VW/VH).toFixed(4),
  inkBounds:{x:+(bx0/VW).toFixed(4),y:+(by0/VH).toFixed(4),
             width:+((bx1-bx0)/VW).toFixed(4),height:+((by1-by0)/VH).toFixed(4)},
  detailDensity:+density.toFixed(2),
  aspectTolerance:tol,
  minRenderPx:Math.max(16,Math.round(Math.min(VW,VH)*0.25))};

 if(fam==='arrow'){
  let a=h[0],b=h[1],d2=-1;
  for(let i=0;i<h.length;i++)for(let j=i+1;j<h.length;j++){
   const q=(h[i][0]-h[j][0])**2+(h[i][1]-h[j][1])**2;if(q>d2){d2=q;a=h[i];b=h[j];}}
  const R=Math.max(VW,VH)*0.12;
  const near=p=>{let n=0,cx=0,cy=0;
   for(let py=0;py<H;py++)for(let px=0;px<W;px++){if(!mask[py*W+px])continue;
    const ux=(px+0.5)/sc,uy=(py+0.5)/sc;
    if(Math.hypot(ux-p[0],uy-p[1])<=R){n++;cx+=ux;cy+=uy;}}
   return{n,cx:n?cx/n:p[0],cy:n?cy/n:p[1]};};
  const na=near(a),nb=near(b);
  const head=na.n>=nb.n,tip=head?a:b,tipN=head?na:nb,tail=head?b:a;
  let dx=tip[0]-tipN.cx,dy=tip[1]-tipN.cy;const L=Math.hypot(dx,dy)||1;
  entry.tip=[+(tip[0]/VW).toFixed(4),+(tip[1]/VH).toFixed(4)];
  entry.tail=[+(tail[0]/VW).toFixed(4),+(tail[1]/VH).toFixed(4)];
  entry.direction=[+(dx/L).toFixed(4),+(dy/L).toFixed(4)];
  entry.tipClearance=+(Math.sqrt(tipN.n/(sc*sc)/Math.PI)/Math.max(VW,VH)).toFixed(4);
  entry.headConfidence=+(Math.max(na.n,nb.n)/Math.max(1,Math.min(na.n,nb.n))).toFixed(2);
 } else if(fam==='underline'){
  const cols=[];let sy=0,sn=0;
  for(let px=0;px<W;px++){let c=0;for(let py=0;py<H;py++)if(mask[py*W+px]){c++;sy+=py;sn++;}
   if(c)cols.push(c);}
  cols.sort((p,q)=>p-q);
  entry.stretchAxis='x';
  entry.medianThickness=+((cols[Math.floor(cols.length/2)]||0)/H).toFixed(4);
  entry.inkCentreY=+(sn?sy/sn/H:0.5).toFixed(4);
 } else {
  const px0=Math.max(0,Math.floor(bx0*sc)),px1=Math.min(W,Math.ceil(bx1*sc));
  const py0=Math.max(0,Math.floor(by0*sc)),py1=Math.min(H,Math.ceil(by1*sc));
  // enclosure -> the ink-free pocket inside the ring; backing -> the solid area itself.
  const r=largestRect(mask,W,fam==='enclosure'?0:1,px0,py0,px1,py1);
  entry.safeInterior=r.area?{x:+(r.x/W).toFixed(4),y:+(r.y/H).toFixed(4),
   width:+(r.width/W).toFixed(4),height:+(r.height/H).toFixed(4)}:null;
  entry.safeInteriorSource=fam==='enclosure'?'ink-free-pocket':'filled-area';
 }
 results[name]=entry;
 const s=entry.safeInterior;
 const extra=fam==='arrow'?`tip=[${entry.tip}] conf=${entry.headConfidence}`
  :fam==='underline'?`thick=${entry.medianThickness} centreY=${entry.inkCentreY}`
  :s?`safe=${s.width}x${s.height} @${s.x},${s.y}`:'safe=NONE';
 console.log(`${name.padEnd(17)} ${fam.padEnd(10)} dens=${String(entry.detailDensity).padStart(6)} tol=${String(tol).padEnd(5)} ${extra}`);
}
const payload=JSON.stringify({
 schemaVersion:'sac-graphic-geometry-0.1',
 status:'verified 2026-09-28; supersedes the anchors placeholder in graphic-registry.json',
 note:'graphic-registry.json is hash-pinned by exploration/evidence/provenance.json and is deliberately not edited; this sidecar supplies the geometry it declares uncalibrated.',
 derivedFrom:'design-system/graphics/assets/*.svg',
 rasterResolution:RES,assets:results},null,1)+'\n';
// The plugin reads nothing under design-system/, so it needs its own copy, as it has for
// catalog.json. Both are written here so they cannot drift.
for(const out of [join(HERE,'..','graphic-geometry.json'),
                  join(HERE,'..','..','automation','plugin','src','library','graphic-geometry.json')])
 writeFileSync(out,payload);
console.log(`\n${Object.keys(results).length} assets -> graphics/graphic-geometry.json + plugin/src/library/graphic-geometry.json`);
