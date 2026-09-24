import type {Plan,Asset} from '../campaign/planner';
import {categoryPhoto} from '../campaign/media';
import {compactBoxes,campaignSurface} from '../campaign/variation';
import {C,P,paint,frame,stack,label,rect,instance,mark,texture} from './canvas';
import {photo,cta} from './assets';
import {urgency} from './copy';

function fitHeight(text:TextNode,height:number){
 for(let i=0;i<12&&text.height>height;i++)text.fontSize=(text.fontSize as number)*.9;
}

/** Compact placements preserve all copy while changing grouping, alignment and hierarchy. */
export async function compact(parent:FrameNode,plan:Plan,a:Asset,v:number){
 const s=plan.styles[v],f=plan.fields,mobile=a.width<600;
 const phaseLead=/today|tdy|tomorrow|tmr|final/i.test(a.phase)?urgency(a.phase)+' · ':'';
 const offerText=`${phaseLead}Extra ${f.offer} Off ${f.qualifier}`;
 if(mobile){
  const n=stack(parent,a.placement+' / '+s.layout,a.width,12,16),w=a.width-32;
  n.minHeight=a.height;n.fills=[paint(campaignSurface(s))];
  if(s.layout==='split'){
   label(n,'Offer / editorial left',offerText,w,19,'ExtraBold');
   const line=frame(n,'Graphic / emphasizes offer',w,8);line.fills=[];
   await mark(line,s,0,0,w*.58,8,s.line,'emphasizes offer');
   label(n,'Coupon and dates',`${f.code} · ${f.dates}`,w,14,'Bold');
  }else if(s.layout==='stack'){
   const banner=stack(n,'Offer / centered color band',w,6,12);
   banner.fills=[paint(s.accent==='Green'?C.green:C.orange)];
   label(banner,'Offer',offerText,w-24,20,'ExtraBold',C.ink,'CENTER');
   label(n,'Coupon',`CODE ${f.code}`,w,17,'ExtraBold',C.ink,'CENTER');
   label(n,'Dates',f.dates,w,13,'Regular',C.ink,'CENTER');
  }else{
   const row=frame(n,'Offer and redemption / two columns',w,1);
   row.fills=[];row.layoutMode='HORIZONTAL';row.primaryAxisSizingMode='FIXED';row.counterAxisSizingMode='AUTO';row.itemSpacing=12;
   const left=stack(row,'Offer / display',Math.floor((w-12)*.52),6);
   label(left,'Offer',`${phaseLead}Extra ${f.offer} Off`,left.width,24,'ExtraBold');
   label(left,'Qualifier',f.qualifier,left.width,14,'Bold');
   const right=stack(row,'Coupon / outlined grouping',w-left.width-12,8,10);
   right.fills=[paint(C.white)];right.strokes=[paint(C.ink)];right.strokeWeight=1;
   label(right,'Coupon',f.code,right.width-20,14,'ExtraBold',C.ink,'CENTER');
   label(right,'Dates',f.dates,right.width-20,12,'Regular',C.ink,'CENTER');
  }
  if(a.placement==='CB')await cta(n,f.cta,w,true,s.cta);
  return n;
 }
 const n=frame(parent,a.placement==='GT'?'Global Text (GT)':a.placement,a.width,a.height),pad=32;n.fills=[paint(campaignSurface(s))];
 const boxes=compactBoxes(s,a.width,a.height),o=boxes.offer,c=boxes.coupon,b=boxes.cta;
 const title=label(n,'Offer',offerText,o.width,34,'ExtraBold');title.x=o.x;title.y=pad;fitHeight(title,a.height-pad*2-12);
 await mark(n,s,o.x,Math.min(a.height-24,title.y+title.height+8),o.width*.65,10,s.line,'emphasizes offer');
 const coupon=label(n,'Coupon and dates',`${f.code}\n${f.dates}`,c.width,25,'Bold',C.ink,'CENTER');fitHeight(coupon,a.height-32);coupon.x=c.x;coupon.y=(a.height-coupon.height)/2;
 await instance(n,P('Promo/CTA',{Label:f.cta,Treatment:s.cta,'Show icon':false}),b.x,b.y,b.width,b.height,true);
 return n;
}

/** CPLP: editorial label, pursuit-photo band, or graphic poster; never a color-only shuffle. */
export async function categoryTile(parent:FrameNode,plan:Plan,title:string,v:number,w:number,h:number,photoBand=false){
 const s=plan.styles[v],mobile=w<600,n=frame(parent,'Category / '+title+' / '+s.layout,w,h);
 n.clipsContent=true;const pad=mobile?20:56,accent=s.accent==='Green'?C.green:C.orange;
 const photographic=photoBand||s.layout==='stack';
 let color=C.ink,align:'LEFT'|'CENTER'='LEFT',tw=w-pad*2-w*.12,fs=mobile?30:100;
 if(photographic){
  const id=categoryPhoto(title);if(id)await photo(n,plan,id,0,0,w,h);
  const scrim=rect(n,'Text contrast scrim',0,0,w,h,C.ink);scrim.opacity=.45;color=C.white;fs=Math.min(70,w*.067);
 }else if(s.layout==='split'){
  n.fills=[paint(C.cream)];rect(n,'Accent rail / groups category',0,0,mobile?6:14,h,accent);
 }else{
  n.fills=[paint(accent)];texture(n,w,h);color=C.white;align='CENTER';tw=w-pad*2;fs=Math.min(144,w*.11);
 }
 const t=label(n,'Category label',title,tw,fs,'ExtraBold',color,align);t.x=pad;
 if(!photographic)t.textCase='UPPER';fitHeight(t,h-(mobile?56:120));t.y=(h-t.height)/2;
 if(photographic){
  await mark(n,s,w-pad-w*.09,h*.52,w*.09,h*.24,'Graphic/Arrow/arrow-01','points to category destination','Cream');
  // Keep the offer ribbon above the label instead of crossing its text.
  const ribbon=frame(n,'Ribbon / promotes category offer',w*.52,mobile?26:54);ribbon.fills=[paint(accent)];ribbon.x=w-ribbon.width;ribbon.y=0;
  label(ribbon,'Ribbon offer',`EXTRA ${plan.fields.offer} OFF`,ribbon.width,mobile?13:28,'ExtraBold',C.ink,'CENTER');
 }else if(s.layout==='split'){
  await mark(n,s,pad,t.y+t.height+8,tw*.6,mobile?8:20,s.line,'emphasizes category');
  await mark(n,s,w-pad-w*.08,(h-w*.08)/2,w*.08,w*.08,'Graphic/Arrow/arrow-01','points to category destination','Ink');
 }else await mark(n,s,w*.3,h-(mobile?22:50),w*.4,mobile?8:20,s.line,'anchors category label','Cream');
 return n;
}

export async function badgeFrame(parent:FrameNode,plan:Plan,w:number,h:number,v:number){
 const s=plan.styles[v],f=plan.fields,small=w<200,mobile=w<600,accent=s.accent==='Green'?C.green:C.orange;
 const n=stack(parent,'Promotion badge / '+s.layout,w,8,12);n.minHeight=h;
 const fs=small?15:mobile?19:25,ds=small?11:mobile?13:18;
 if(s.layout==='split'){
  n.fills=[paint(C.cream)];n.strokeLeftWeight=4;n.strokes=[paint(accent)];n.strokeTopWeight=0;n.strokeRightWeight=0;n.strokeBottomWeight=0;
  label(n,'Badge offer',`Extra ${f.offer} Off`,w-24,fs,'ExtraBold');
  label(n,'Badge redemption',`${f.code} · ${f.dates}`,w-24,ds,'Bold');
 }else if(s.layout==='stack'){
  n.fills=[paint(accent)];label(n,'Badge offer',`Extra ${f.offer} Off`,w-24,fs,'ExtraBold',C.ink,'CENTER');
  label(n,'Badge coupon',f.code,w-24,ds,'ExtraBold',C.ink,'CENTER');label(n,'Badge dates',f.dates,w-24,ds,'Regular',C.ink,'CENTER');
 }else{
  n.fills=[paint(C.white)];n.strokes=[paint(C.ink)];n.strokeWeight=1;
  label(n,'Badge offer',`Extra ${f.offer} Off`,w-24,fs,'ExtraBold',C.ink,'CENTER');
  const code=stack(n,'Coupon / inset',w-24,4,6);code.fills=[paint(C.cream)];label(code,'Badge coupon',f.code,w-36,ds,'ExtraBold',C.ink,'CENTER');
  label(n,'Badge dates',f.dates,w-24,ds,'Regular',C.ink,'CENTER');
 }
 return n;
}
