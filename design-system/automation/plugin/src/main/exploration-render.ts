import type {Plan} from '../campaign/planner';
import {explorationRegions} from '../campaign/exploration';
import {hashSeed,type Box} from '../campaign/variation';
import {steppedWindow} from '../campaign/media';
import {recordScene,recordUnmet,type Mark} from '../campaign/principles';
import {finishedCopy} from '../library/finished-contract';
import {resolveMaster,apply} from '../library/render';
import {C,P,frame,paint,instance,setTone,legibleTones} from './canvas';

type Photo=(parent:FrameNode,key:string,b:Box)=>Promise<RectangleNode>;
/** A paper backing copies the registered vector paths. It never resizes an immutable instance descendant. */
export async function paperBacking(parent:FrameNode,family:string,box:Box,color:'Cream'|'Orange'|'Green'){
 const master=await resolveMaster(P(family));const vectors=master.findAllWithCriteria({types:['VECTOR']});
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
 const tone=s.level===2?'Ink':s.foreground==='cream'?'Cream':'Ink',copy=finishedCopy(f.offer,f.code,phase);
 // Marks are toned against the surface they sit on, never chosen blind: an orange ring on an
 // orange hero is invisible. Seeded choice among the legible options keeps variation.
 const surfaceHex=s.level===2?C.cream:C[s.surface];
 const markOptions=legibleTones(surfaceHex),pickTone=hashSeed(s.recipe+'|'+s.surface);
 const markTone=markOptions[pickTone%markOptions.length];
 const ctaOptions=legibleTones(surfaceHex,3,['Ink','Orange','Cream']);
 const ctaTreatment=ctaOptions[(pickTone>>>3)%ctaOptions.length];
 // Every choice below comes from the exploration guide. Where the guide asks for something
 // the design system cannot express yet, it is recorded as an unmet request rather than
 // silently dropped -- that list is the capability backlog.
 const unmet:string[]=[];
 if(s.prefixOrientation==='rotated-90')unmet.push('rotated-90 prefix (pendingCapabilities.rotated-prefix)');
 if(s.offerTexture==='grain')unmet.push('grain offer texture (pendingCapabilities.offer-grain-texture)');
 if(s.couponPosition==='above')unmet.push('coupon above the offer (Promo/Message slot order is fixed)');
 if(s.device!=='none'&&s.target!=='offer')unmet.push(`${s.device} on ${s.target} (only the offer has an emphasis slot)`);
 if(s.crop!=='centred')unmet.push(`${s.crop} crop (renderer does not yet apply image.crop)`);
 const emphasise=s.device!=='none'&&s.target==='offer'&&s.graphicCount>0&&!!s.deviceFamily;
 const amountTone=s.offerTreatment==='contrasting'?(tone==='Cream'?'Ink':'Cream'):tone;

 const recipe=P('Promo/Message',{Align:s.align,Tone:tone,
   'Show urgency':true,'Show support':!!f.qualifier,'Show coupon':true,'Show dates':!!f.dates,'Show CTA':true},{
  Urgency:P('Promo/Urgency',{Label:copy.urgency,Treatment:tone==='Cream'?'PlainCream':'PlainInk'}),
  Offer:P('Offer/Lockup',{Layout:s.lockupLayout,Tone:tone,'Show prefix':true,'Show qualifier':false,'Show emphasis':emphasise},{
   Prefix:P('Offer/Copy',{Text:copy.prefix,Role:'Prefix',Tone:tone}),
   Amount:P('Offer/Amount',{Value:f.offer.replace('%',''),Unit:'%','Show unit':true,Size:'XL',Tone:amountTone}),
   Suffix:P('Offer/Copy',{Text:'OFF',Role:'Suffix',Tone:tone}),
   'Offer emphasis':P(s.deviceFamily??s.circle),
   Qualifier:P('Offer/Copy',{Text:f.qualifier||' ',Role:'Qualifier',Tone:tone})}),
  Support:P('Offer/Copy',{Text:f.qualifier||' ',Role:'Support',Tone:tone}),
  Coupon:P('Promo/Coupon',{Prefix:'CODE','Show prefix':true,Code:f.code,Layout:'Inline',Tone:tone}),
  Dates:P('Offer/Copy',{Text:f.dates||' ',Role:'Date',Tone:tone}),
  CTA:P('Promo/CTA',{Label:f.cta,Treatment:ctaTreatment,'Show icon':false})});
 const content=(await resolveMaster(recipe)).createInstance();n.appendChild(content);await apply(content,recipe);
 content.name='Promo message / offer, coupon, dates and CTA';
 content.resize(box.width,content.height);
 if(content.height>box.height)content.rescale(box.height/content.height);
 content.x=box.x+(box.width-content.width)/2;content.y=box.y+(box.height-content.height)/2;
 setTone(content,markTone);

 // Check the composition against the authored principles at this degree's enforcement.
 const marks:Mark[]=[];
 const rel=(node:SceneNode)=>{const a=node.absoluteBoundingBox,r=n.absoluteBoundingBox;
  return a&&r?{x:a.x-r.x,y:a.y-r.y,width:a.width,height:a.height}:null;};
 const mark=(id:string,role:string,node:SceneNode|null,extra:Partial<Mark>={})=>{
  if(!node)return;const box2=rel(node);if(box2)marks.push({id,role,box:box2,...extra});};
 mark('offer','offer',content.findOne(x=>x.name==='Amount'));
 mark('urgency','urgency',content.findOne(x=>x.name==='Urgency'),{relation:{predicate:'urgency_for',target:'offer'}});
 mark('coupon','coupon',content.findOne(x=>x.name==='Coupon'),{relation:{predicate:'redeems',target:'offer'}});
 mark('cta','cta',content.findOne(x=>x.name==='CTA'),{relation:{predicate:'acts_on',target:'offer'}});
 mark('qualifier','qualifier',content.findOne(x=>x.name==='Support'),{relation:{predicate:'qualifies',target:'offer'}});
 if(emphasise)mark(s.deviceFamily!,'enclosure',content.findOne(x=>x.name==='Offer emphasis'),
  {relation:{predicate:'emphasizes',target:'offer'}});
 const asset=`${s.degree} / ${s.recipe} / ${Math.round(w)}x${Math.round(h)}`;
 recordScene(asset,{width:w,height:h,marks},s.enforcement);
 if(unmet.length)recordUnmet(asset,unmet);
 if(signature){const logo=await instance(n,P('Brand/Logo',{Tone:s.foreground==='cream'?'Cream':'Ink',Size:'Small'}),w*.75,h*.95,w*.20,h*.045,true);logo.name='SAC / Paid social signature';}
 n.setSharedPluginData('sacCampaign','exploration',JSON.stringify(s));return n;
}
