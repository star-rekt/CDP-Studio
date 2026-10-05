// Emitted by `sac plan`. Paste into the plugin console or use_figma with the
// reference's fileKey. Returns the board digest that `sac compose` consumes.
const TARGET=__NODE_ID__;
const I=n=>n.absoluteRenderBounds||n.absoluteBoundingBox,R=v=>Math.round(v*1000)/1000;
const HX=c=>'#'+[c.r,c.g,c.b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
const WK=(n,o)=>{o=o||[];o.push(n);if(n.children)for(const c of n.children)WK(c,o);return o};
const FL=n=>(Array.isArray(n.fills)?n.fills:[]).filter(f=>f.visible!==false);
const IF=n=>FL(n).find(f=>f.type==='IMAGE'),SF=n=>FL(n).find(f=>f.type==='SOLID');
const UN=(b,f,g)=>{g=g||32;if(!b.length)return 0;let h=0;for(let y=0;y<g;y++){const cy=f.y+(y+.5)*f.height/g;
 for(let x=0;x<g;x++){const cx=f.x+(x+.5)*f.width/g;
 if(b.some(q=>cx>=q.x&&cx<=q.x+q.width&&cy>=q.y&&cy<=q.y+q.height))h++}}return h/(g*g)};
const UB=b=>{if(!b.length)return null;const x=Math.min(...b.map(q=>q.x)),y=Math.min(...b.map(q=>q.y));
 return{x,y,width:Math.max(...b.map(q=>q.x+q.width))-x,height:Math.max(...b.map(q=>q.y+q.height))-y}};
const AC=['#f14222','#79ac41','#d79503'];
const FMT=[[1440,920],[375,680],[1080,1080],[1080,1350],[1080,1920],[1200,826],[1414,239],[1414,164],
 [1440,480],[364,100],[632,108],[375,96],[1516,172]];
const isF=(w,h)=>FMT.some(f=>Math.abs(w-f[0])<=4&&Math.abs(h-f[1])<=4);
const RO=n=>Math.abs(Math.round(n.rotation||0))>=80&&Math.abs(Math.round(n.rotation||0))<=100;
function M(fr){const f=fr.absoluteBoundingBox,nd=WK(fr).slice(1);
 const tx=nd.filter(n=>n.type==='TEXT'&&I(n)&&I(n).height>1),im=nd.filter(n=>IF(n)&&n.type!=='TEXT'&&I(n));
 const bl=UB(tx.map(I)),sz=n=>typeof n.fontSize==='number'?n.fontSize:I(n).height;
 const cap=n=>RO(n)?I(n).width:I(n).height;
 const dp=tx.filter(n=>cap(n)<=sz(n)*1.6&&(n.characters||'').length<=24).sort((a,b)=>sz(b)-sz(a));
 const nu=dp[0]?cap(dp[0]):null;
 const lk=nu?dp.slice(0,6).map(n=>[(n.characters||n.name).slice(0,13),R(sz(n)/sz(dp[0])),Math.round(n.rotation||0),IF(n)?1:0]):[];
 const rot=lk.some(l=>Math.abs(l[2])>=80&&Math.abs(l[2])<=100&&l[1]>0.4);
 let mg=null,ov=0;
 if(bl){mg=R(Math.min(bl.x-f.x,bl.y-f.y,f.x+f.width-bl.x-bl.width,f.y+f.height-bl.y-bl.height)/f.width);
  if(mg<-0.02){ov=1;mg=null}else if(mg<0)mg=0}
 const pc=R(UN(im.map(I),f));
 const lg=im.length?im.slice().sort((a,b)=>I(b).width*I(b).height-I(a).width*I(a).height)[0]:null;
 const an=nd.filter(n=>{const s=SF(n);return s&&AC.indexOf(HX(s.color).toLowerCase())>=0});
 const aa=R(UN(an.filter(n=>I(n)).map(I),f));
 const cx=bl?(bl.x+bl.width/2-f.x)/f.width:null;
 const cr=im.map(n=>{const fi=IF(n);if(fi.scaleMode!=='CROP'||!fi.imageTransform)return null;const m=fi.imageTransform;
  return[R(m[0][0]),R(m[1][1]),R(m[0][2]+m[0][0]/2),R(m[1][2]+m[1][1]/2)]}).filter(Boolean).slice(0,4);
 const pl=[];for(const t of dp.slice(1)){const ti=I(t);
  const p=im.find(n=>{const b=I(n);return b.x<=ti.x&&b.y<=ti.y&&b.x+b.width>=ti.x+ti.width&&b.y+b.height>=ti.y+ti.height});
  const pb=p?I(p):null;
  if(pb&&pb.width/ti.width<=3.5&&pb.height/ti.height<=5&&pb.width*pb.height/(f.width*f.height)<0.4)
   pl.push([R(pb.width/ti.width),R(pb.height/ti.height),typeof p.cornerRadius==='number'?R(p.cornerRadius):null])}
 const kf=isF(Math.round(f.width),Math.round(f.height));
 return{n:fr.name.slice(0,30),s:[Math.round(f.width),Math.round(f.height)],
  cb:kf&&!!nu&&nu/f.height>=0.06,ov,
  a:aa>0.5?'saturated-field':im.length>=4?'collage':pc<0.08?'flat-field-grain-type'
    :pc>0.85&&im.length<=2?'full-bleed-subject-opposite':'band',
  capH:nu?R(nu/f.height):null,bw:bl?R(bl.width/f.width):null,mg,
  cs:cx===null?null:cx<0.45?'L':cx>0.55?'R':'C',lk,lv:lk.length?(rot?'A-rotated-prefix':'B-stacked-prefix'):null,
  gr:tx.some(n=>IF(n))?1:0,pc,ic:im.length,
  rad:lg&&typeof lg.cornerRadius==='number'?R(lg.cornerRadius):null,cr,
  ac:an.length?HX(SF(an[0]).color):null,aa,pl,tc:tx.length};}
const out=[],seen={};let scanned=0,dup=0;
const roots=TARGET?[await figma.getNodeByIdAsync(TARGET)]:figma.root.children;
for(const p of roots){
 if(p.type==='PAGE')await p.loadAsync();
 (function s(n){if(out.length>=40)return;const b=n.absoluteBoundingBox;
  if(b&&n!==p&&isF(Math.round(b.width),Math.round(b.height))){scanned++;const m=M(n);
   if(m.cb){const k=m.s.join('x')+'|'+m.capH+'|'+m.bw+'|'+m.a+'|'+m.lk.map(l=>l[1]).join(',');
    if(seen[k])dup++;else{seen[k]=1;out.push(m)}}
   return}
  if(n.children)for(const c of n.children)s(c)})(p);
}
return JSON.stringify({file:figma.root.name,scanned,dup,kept:out.length,boards:out});
