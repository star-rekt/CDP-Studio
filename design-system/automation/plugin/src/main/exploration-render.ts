import type {Plan} from '../campaign/planner';
import {explorationRegions} from '../campaign/exploration';
import type {Box} from '../campaign/variation';
import {steppedWindow} from '../campaign/media';
import {finishedCopy} from '../library/finished-contract';
import {resolveMaster} from '../library/render';
import {C,P,frame,stack,label,paint,instance} from './canvas';
import {cta} from './assets';

type Photo=(parent:FrameNode,key:string,b:Box)=>Promise<RectangleNode>;
/** A paper backing copies the registered vector paths. It never resizes an immutable instance descendant. */
export async function paperBacking(parent:FrameNode,family:string,box:Box,color:'Cream'|'Orange'|'Green'){
 const master=await resolveMaster(P(family,{Color:color}));const vectors=master.findAllWithCriteria({types:['VECTOR']});
 if(vectors.length!==1)throw Error('Paper component must expose one vector: '+family);
 const n=figma.createVector();parent.appendChild(n);n.name=family+' / contains';n.vectorPaths=JSON.parse(JSON.stringify(vectors[0].vectorPaths));n.resize(box.width,box.height);n.x=box.x;n.y=box.y;n.strokes=[];n.fills=[paint(color==='Cream'?C.cream:color==='Green'?C.green:C.orange)];n.setSharedPluginData('sacCampaign','sourceComponent',master.id);return n;
}
export async function explorationHero(parent:FrameNode,plan:Plan,phase:string,v:number,w:number,h:number,photograph:Photo,signature=false){
 const s=plan.exploration[v],f=plan.fields,b=explorationRegions(s,w,h),n=frame(parent,'Exploration '+s.level+' / '+s.recipe,w,h);n.fills=[paint(C[s.surface])];n.clipsContent=true;
 for(const [i,p]of b.photos.entries()){
  const photo=await photograph(n,'Photo/Collage'+((s.photoOffset+i)%4+1),p);
  if(s.photoShape==='Stepped'){
   const source=await resolveMaster(P('Image/Window',{Shape:'Stepped',Treatment:'Plain'}));
   const image=figma.createVector();n.appendChild(image);image.vectorPaths=[{windingRule:'NONZERO',data:steppedWindow(p.width,p.height)}];image.resize(p.width,p.height);image.x=p.x;image.y=p.y;image.fills=photo.fills;image.strokes=[];image.name='Stepped pursuit photo / SAC stepped-window geometry';image.setSharedPluginData('sacCampaign','sourceComponent',source.id);photo.remove();
  }else photo.cornerRadius=w<600?8:20;
 }
 const pad=Math.max(12,Math.min(w*.028,36)),box=b.copy;
 if(s.level===2)await paperBacking(n,s.paper,{x:box.x-pad,y:box.y-pad,width:box.width+pad*2,height:box.height+pad*2},'Cream');
 const content=stack(n,'Offer, qualifier, coupon and CTA / semantic group',box.width,Math.max(6,Math.min(w*.012,18)));content.x=box.x;content.y=box.y;
 const ink=s.level===2?C.ink:C[s.foreground],mobile=w<600,copy=finishedCopy(f.offer,f.code,phase);
 label(content,'Urgency',copy.urgency,box.width,mobile?16:Math.min(34,w*.026),'Bold',ink);
 if(s.level===3){
  label(content,'Offer prefix','EXTRA',box.width,mobile?22:Math.min(60,w*.046),'ExtraBold',ink);
  const amount=frame(content,'Offer amount / emphasis target',box.width,Math.min(box.width*.43,box.height*.31));amount.fills=[];
  await instance(amount,P('Offer/Amount',{Value:f.offer.replace('%',''),Unit:'%',Size:'XL',Tone:s.foreground==='cream'?'Cream':'Ink','Show unit':true}),0,0,amount.width*.92,amount.height);
  const emphasis=await instance(amount,P(s.circle,{Color:s.foreground==='cream'?'Cream':'Ink'}),0,0,amount.width,amount.height);emphasis.name='Graphic / emphasizes offer amount';amount.insertChild(0,emphasis);emphasis.opacity=.7;
  label(content,'Offer suffix','OFF',box.width,mobile?28:Math.min(68,w*.055),'ExtraBold',ink);
 }else label(content,'Offer',copy.fullOffer,box.width,mobile?35:Math.min(90,w*.070),'ExtraBold',ink);
 label(content,'Qualifier',f.qualifier,box.width,mobile?18:Math.min(32,w*.03),'Bold',ink);
 if(s.level===3){
  const coupon=frame(content,'Coupon / enclosed redemption instructions',box.width,mobile?65:108);coupon.fills=[];
  await paperBacking(coupon,'Graphic/Paper/torn-paper-wide',{x:0,y:0,width:coupon.width,height:coupon.height},s.surface==='orange'?'Cream':'Orange');
  const code=label(coupon,'Coupon',copy.coupon,box.width-pad*2,mobile?23:Math.min(48,w*.042),'ExtraBold',C.ink);code.x=pad;code.y=(coupon.height-code.height)/2;
 }else{
  const code=label(content,'Coupon',copy.coupon,box.width,mobile?22:Math.min(42,w*.035),'Bold',C.ink);
  const underline=frame(content,'Underline / emphasizes coupon',box.width,mobile?7:12);underline.fills=[];
  await instance(underline,P(s.line,{Color:'Ink'}),0,0,Math.min(code.width*.7,box.width),underline.height);
 }
 label(content,'Dates',f.dates,box.width,mobile?13:Math.min(24,w*.02),'Regular',ink);
 await cta(content,f.cta,box.width,mobile,s.level===3?'Cream':'Ink');
 // Reflow first, then uniformly fit the complete group. No text or dates are dropped.
 if(content.height>box.height)content.rescale(box.height/content.height);
 content.x=box.x+(box.width-content.width)/2;content.y=box.y+(box.height-content.height)/2;
 if(signature){const logo=await instance(n,P('Brand/Logo',{Tone:s.foreground==='cream'?'Cream':'Ink',Size:'Small'}),w*.75,h*.95,w*.20,h*.045,true);logo.name='SAC / Paid social signature';}
 n.setSharedPluginData('sacCampaign','exploration',JSON.stringify(s));return n;
}
