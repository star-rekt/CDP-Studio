import type {Plan,CampaignFields} from '../campaign/planner';
import {explorationRegions,groundedRegions,regionsFromReference,replayElements,treatmentIsDistinct} from '../campaign/exploration';
import {parameters} from '../campaign/guide';
import {hashSeed,type Box} from '../campaign/variation';
import {steppedWindow,type CropRequest} from '../campaign/media';
import {recordScene,recordUnmet,type Mark} from '../campaign/principles';
import {grounding,elementsFromSpec,elementsFromAsset} from '../campaign/grounding';
import {leadPlan} from '../campaign/lead-copy';
import {finishedCopy} from '../library/finished-contract';
import {resolveMaster,apply} from '../library/render';
import {C,P,frame,paint,instance,setTone,legibleTones,type ToneName} from './canvas';
import {replayOnto,notchAroundCopy} from './replay';
import {offerScale} from './offer-scale';

type Photo=(parent:FrameNode,key:string,b:Box,crop:CropRequest)=>Promise<RectangleNode>;
/** A paper backing copies the registered vector paths. It never resizes an immutable instance descendant. */
export async function paperBacking(parent:FrameNode,family:string,box:Box,color:'Cream'|'Orange'|'Green'){
 const master=await resolveMaster(P(family));const vectors=master.findAllWithCriteria({types:['VECTOR']});
 if(vectors.length!==1)throw Error('Paper component must expose one vector: '+family);
 const n=figma.createVector();parent.appendChild(n);n.name=family+' / contains';n.vectorPaths=JSON.parse(JSON.stringify(vectors[0].vectorPaths));n.resize(box.width,box.height);n.x=box.x;n.y=box.y;n.strokes=[];n.fills=[paint(color==='Cream'?C.cream:color==='Green'?C.green:C.orange)];n.setSharedPluginData('sacCampaign','sourceComponent',master.id);return n;
}
/** The sale name the BRIEF gave. readDraft never leaves the name empty: with no
 *  Sale Name value it substitutes the coupon code plus "Bump", and a hero that
 *  leads with a coupon code is a copy error, so the derived form counts as no
 *  name and lead-copy's placeholder takes the leading line instead. */
export const briefSaleName=(f:CampaignFields)=>f.name.trim()===(f.code?f.code+' Bump':'Bump campaign')?'':f.name;
export async function explorationHero(parent:FrameNode,plan:Plan,phase:string,v:number,w:number,h:number,photograph:Photo,signature=false){
 const s=plan.exploration[v],f=plan.fields;
 // A reference board contributes the SHAPE of the composition, not just its
 // details. When one is supplied, its archetype and copy side choose the
 // regions; the seeded recipe is what runs when nothing was measured.
 const g=grounding(),bundle=g.grounded?g.bundles(plan.exploration.length,[w,h])[v]:undefined;
 // A cached interpretation names each element's role, so a texture is never
 // drawn as a photograph. It outranks the scraper; the scraper is the
 // fallback for a reference nobody has interpreted yet.
 // Asset type first: a dissected asset of the SAME TYPE as this frame.
 // Then the flat spec, which selects by shape. Then the scraper.
 const replay=bundle&&bundle.match?elementsFromAsset(bundle.match,w,h)
  :bundle&&bundle.spec?elementsFromSpec(bundle.spec,w,h)
  :bundle&&bundle.vars&&bundle.vars.elements&&bundle.vars.elements.length
  ?replayElements(bundle.vars.elements,w,h):null;
 // The reference's own copy rect places the copy, so a variant's moved copyX,
 // copyW and align actually show on the board. groundedRegions is the fallback
 // for a bundle carrying no variables at all.
 const b=bundle&&bundle.rv?regionsFromReference(bundle.rv,w,h)
  :bundle?groundedRegions(bundle.archetype,bundle.copySide,w,h):explorationRegions(s,w,h);
 let replayHost:{x:number;y:number;width:number;height:number}|undefined;
 const label=bundle?'Reference '+bundle.archetype+' · '+(bundle.referenceName??bundle.reference):'Exploration '+s.level+' / '+s.recipe;
 const n=frame(parent,label,w,h);n.fills=[paint(C[s.surface])];n.clipsContent=true;

 if(bundle)n.setSharedPluginData('sacCampaign','groundedIn',JSON.stringify({
  reference:bundle.reference,name:bundle.referenceName,archetype:bundle.archetype,
  copySide:bundle.copySide,capHeight:bundle.capHeight,boards:bundle.boards,notes:bundle.notes,
   // The design variables this variant was built from, and which of them it
   // moved away from the reference. A designer can read these off the frame and
   // see WHY two variants differ, instead of guessing.
   rv:bundle.rv,rvMoved:bundle.rvMoved}));
 // The guide names the crop; guide.parameters says how much. A measured crop
 // window overrides it, because that is the one crop value a reference carries.
 const cropSpec=parameters('image.crop',s.crop);
 const measuredZoom=bundle&&bundle.cropWindow?Math.max(1,Math.min(1,w*2731/(h*4096))/bundle.cropWindow):undefined;
 const crop:CropRequest={focus:cropSpec.focus==='authored'?'authored':'centre',zoom:measuredZoom??cropSpec.zoom??1};
 if(replay){
  const played=await replayOnto(n,replay,async(box,i)=>
   photograph(n,'Photo/Collage'+((s.photoOffset+i)%4+1),box,crop));
  if(played.copyHost)replayHost={x:played.copyHost.box.x,y:played.copyHost.box.y,
   width:played.copyHost.box.width,height:played.copyHost.box.height};
  n.setSharedPluginData('sacCampaign','replay',JSON.stringify({
   board:bundle!.sourceBoard,elements:played.drawn,
   outlined:replay.filter(e=>e.strokeColor).length,
   images:replay.filter(e=>e.fill==='image').length,skipped:played.skipped,
   assetType:bundle!.match?bundle!.match.asset.type:null,
   matchedBy:bundle!.match?bundle!.match.matchedBy:null,
   matchNote:bundle!.match?bundle!.match.note??null:null}));
 }

 for(const [i,p]of (replay?[]:b.photos).entries()){
  const photo=await photograph(n,'Photo/Collage'+((s.photoOffset+i)%4+1),p,crop);
  if(s.photoShape==='Stepped'){
   const source=await resolveMaster(P('Image/Window',{Shape:'Stepped',Treatment:'Plain'}));
   const image=figma.createVector();n.appendChild(image);image.vectorPaths=[{windingRule:'NONZERO',data:steppedWindow(p.width,p.height)}];image.resize(p.width,p.height);image.x=p.x;image.y=p.y;image.fills=photo.fills;image.strokes=[];image.name='Stepped pursuit photo / SAC stepped-window geometry';image.setSharedPluginData('sacCampaign','sourceComponent',source.id);photo.remove();
  }else photo.cornerRadius=grounding().photoRadius(p.width,p.height).value;   // measured, not 8-or-20
 }
 if(!replay&&bundle&&(b as {fullBleed?:boolean}).fullBleed){
  const sc=figma.createRectangle();n.appendChild(sc);sc.name='Legibility scrim';sc.resize(w,h);sc.x=0;sc.y=0;
  const toLeft=bundle.copySide!=='R';
  sc.fills=[{type:'GRADIENT_LINEAR',gradientTransform:toLeft?[[-1,0,1],[0,1,0]]:[[1,0,0],[0,1,0]],
   gradientStops:[{position:0,color:{r:.04,g:.04,b:.04,a:.04}},
    {position:.5,color:{r:.04,g:.04,b:.04,a:.44}},
    {position:1,color:{r:.04,g:.04,b:.04,a:.86}}]}];
 }
 const pad=Math.max(12,Math.min(w*.028,36));
 // Prefer the reference's measured type block: it is where the copy actually
 // sat, rather than whichever element happens to enclose it.
 const ma=bundle&&bundle.match&&bundle.match.asset.copy;
 const sc=ma?{rect:ma.rect,tone:ma.tone,align:ma.align,capHeight:ma.capHeight}
  :bundle&&bundle.spec&&bundle.spec.copy;
 const tb=sc?{x:sc.rect[0],y:sc.rect[1],w:sc.rect[2],h:sc.rect[3]}
  :bundle&&bundle.vars&&bundle.vars.typeBlock;
 const inset=replayHost?Math.max(8,replayHost.width*.055):0;
 const box=tb?{x:tb.x*w,y:tb.y*h,width:tb.w*w,height:tb.h*h}
  :replayHost?{x:replayHost.x+inset,y:replayHost.y+inset,
   width:replayHost.width-inset*2,height:replayHost.height-inset*2}:b.copy;
 if(s.level===2&&!replay)await paperBacking(n,s.paper,{x:box.x-pad,y:box.y-pad,width:box.width+pad*2,height:box.height+pad*2},'Cream');
 // Type colour follows what is behind it. Under a reference that is the fill of
 // the element the copy sits on: light ground takes ink, photography takes cream.
 // What is actually behind the copy, measured by overlap. Keying off the host
 // element missed the common case: the type block sitting over a photo that is
 // not its container, which is where the negative-space copy became illegible.
 const tbRect=bundle&&bundle.vars&&bundle.vars.typeBlock
  ?{x:bundle.vars.typeBlock.x*w,y:bundle.vars.typeBlock.y*h,
    width:bundle.vars.typeBlock.w*w,height:bundle.vars.typeBlock.h*h}:null;
 const coverage=(replay&&tbRect)?replay.filter(e=>e.fill==='image'&&!e.coversFrame).reduce((acc,e)=>{
  const ox=Math.max(0,Math.min(tbRect.x+tbRect.width,e.box.x+e.box.width)-Math.max(tbRect.x,e.box.x));
  const oy=Math.max(0,Math.min(tbRect.y+tbRect.height,e.box.y+e.box.height)-Math.max(tbRect.y,e.box.y));
  return acc+ox*oy;},0)/Math.max(1,tbRect.width*tbRect.height):0;
 const groundEl=replay?replay.find(e=>e.coversFrame):undefined;
 const groundDark=!!groundEl&&(groundEl.fill==='image'||groundEl.fillColor===C.ink);
 // The interpretation states the tone directly; measurement is the fallback.
 const onDark=sc?sc.tone==='cream':(coverage>0.3||groundDark);
 const tone=replay?(onDark?'Cream':'Ink'):s.level===2?'Ink':s.foreground==='cream'?'Cream':'Ink';
 const copy=finishedCopy(f.offer,f.code,phase);
 // Every choice below comes from the exploration guide. Where the guide asks for something
 // the design system cannot express yet, it is recorded as an unmet request rather than
 // silently dropped -- that list is the capability backlog.
 const unmet:string[]=[];
 // The guide picks the accent hue. legibleTones only vetoes it -- an orange ring on an orange
 // hero is not a mark -- and a veto is reported, so the renderer never quietly substitutes its
 // own colour preference for the guide's.
 const surfaceHex=s.level===2?C.cream:C[s.surface];
 const markOptions=legibleTones(surfaceHex),pickTone=hashSeed(s.recipe+'|'+s.surface);
 const requestedTone=s.accent as ToneName;
 const accentLegible=markOptions.includes(requestedTone);
 // A reference states which hue carries the accent; only fall back to the
 // guide's request, and the legibility veto, when there is no reference.
 const refTone:ToneName|undefined=bundle
  ?(bundle.accent==='#79ac41'?'Green':bundle.accent==='#f14222'?'Orange':undefined)
  :undefined;
 const markTone=refTone&&markOptions.includes(refTone)?refTone
  :accentLegible?requestedTone:markOptions[pickTone%markOptions.length];
 if(!accentLegible&&!refTone)unmet.push(`${s.accent} accent on ${s.surface} (contrast below 3:1; used ${markTone})`);
 const ctaOptions=legibleTones(surfaceHex,3,['Ink','Orange','Cream']);
 const ctaTreatment=ctaOptions[(pickTone>>>3)%ctaOptions.length];
 if(s.prefixOrientation==='rotated-90')unmet.push('rotated-90 prefix (pendingCapabilities.rotated-prefix)');
 if(s.offerTexture==='grain')unmet.push('grain offer texture (pendingCapabilities.offer-grain-texture)');
 if(s.couponPosition==='above')unmet.push('coupon above the offer (Promo/Message slot order is fixed)');
 if(s.device!=='none'&&s.target!=='offer')unmet.push(`${s.device} on ${s.target} (only the offer has an emphasis slot)`);
 if(s.graphicCount>1)unmet.push(`${s.graphicCount} accents (Offer/Lockup exposes one emphasis slot; rendered 1)`);
 if(s.choice['text.copySide']==='centre')unmet.push('centred copy (regions mirror left and right only; rendered right)');
 if(s.choice['colour.surface']==='photo')unmet.push('photographic surface (no photo-backed surface exists; rendered flat cream)');
 if(!treatmentIsDistinct(s,w,h))unmet.push(`${s.choice['image.treatment']} treatment (regions identical to another treatment at ${Math.round(w)}x${Math.round(h)})`);
 // A seeded emphasis mark on top of a reference's own composition is the
 // floating decoration the published work never uses.
 const emphasise=!replay&&s.device!=='none'&&s.target==='offer'&&s.graphicCount>0&&!!s.deviceFamily;
 const amountTone=s.offerTreatment==='contrasting'?(tone==='Cream'?'Ink':'Cream'):tone;

 // On a named sale the sale name leads: it takes the one dominant slot the
 // lockup exposes and the offer drops to the supporting slot the role map
 // names. With the offer leading, lead is null and every slot below keeps the
 // text it has always been given.
 const lead=leadPlan(grounding().leadsWith,'Promo/Message',briefSaleName(f));
 const slot=(role:string,offerLed:string)=>!lead?offerLed
  :role===lead.lead?lead.leadText:role===lead.support?copy.fullOffer:offerLed;
 const recipe=P('Promo/Message',{Align:s.align,Tone:tone,
   'Show urgency':true,'Show support':!!f.qualifier,'Show coupon':true,'Show dates':!!f.dates,'Show CTA':true},{
  Urgency:P('Promo/Urgency',{Label:copy.urgency,Treatment:tone==='Cream'?'PlainCream':'PlainInk'}),
  Offer:P('Offer/Lockup',{Layout:s.lockupLayout,Tone:tone,'Show prefix':lead?.props['Show prefix']??true,'Show qualifier':false,'Show emphasis':emphasise},{
   Prefix:P('Offer/Copy',{Text:slot('Prefix',copy.prefix),Role:'Prefix',Tone:tone}),
   Amount:P('Offer/Amount',{Value:slot('Amount',f.offer.replace('%','')),Unit:'%','Show unit':lead?.props['Show unit']??true,Size:'XL',Tone:amountTone}),
   Suffix:P('Offer/Copy',{Text:slot('Suffix','OFF'),Role:'Suffix',Tone:tone}),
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
 // Flush left against the measured type block when grounded; centred otherwise.
 // Alignment is stated by the asset: this campaign sets hero and social copy
 // flush left, but GT, CB and CPLP centre theirs.
 const centred=ma?ma.align==='centre':false;
 const place=()=>{content.x=(replay&&!centred)?box.x:box.x+(box.width-content.width)/2;
  content.y=replay?box.y:box.y+(box.height-content.height)/2;};
 place();
 // The correction finished-render applies, on this path too: the offer is set to
 // the cap height the reference measured rather than whatever resizing to the
 // block width happens to give it. The live board measurement is preferred and
 // the dissection's own capHeight is the fallback, so a reference answered from
 // the bundled dissections -- no Figma token, the normal case -- still sets type
 // scale. The measured block bounds BOTH axes: resizing to the block width above
 // already spent the horizontal room, so this reduces an overshoot to the
 // measured cap and reports a shortfall. It never buys room by growing the
 // lockup out of the block it was measured inside.
 // Same chain as finishedHero: the variant's own moved cap height leads, then
 // the live measurement, then the dissection's raw value.
 const capRatio=bundle?(bundle.rv?bundle.rv.capHeight:null)||bundle.capHeight||(sc?sc.capHeight:null):null;
 let capNote='';
 if(capRatio){
  const amount=content.findOne(x=>x.name==='Amount') as (SceneNode&{absoluteRenderBounds?:Rect|null;absoluteBoundingBox?:Rect|null})|null;
  const render=amount?amount.absoluteRenderBounds??null:null,ink=render??(amount?amount.absoluteBoundingBox??null:null);
  if(ink&&ink.height>1){
   // Top-anchored under a replay and centred in the block otherwise, so the
   // frame bound differs between the two.
   const edge=(bundle!.margin??0)*w,cy=box.y+box.height/2;
   const frameRoom=replay?h-edge-box.y:2*Math.min(h-edge-cy,cy-edge);
   const os=offerScale({capRatio,frameH:h,ink:ink.height,fromRenderBounds:!!render,maxW:box.width,
    maxH:Math.max(0,Math.min(box.height,frameRoom)),lockupW:content.width,lockupH:content.height});
   if(os.applied>.05&&Math.abs(os.applied-1)>.02){content.rescale(os.applied);place();}
   if(os.clipped)capNote='offer scale: this reference sets the offer cap at '+Math.round(capRatio*1000)/10+'% of frame height and Promo/Message reaches '+Math.round(os.applied*ink.height/os.want*100)+'% of it within the measured copy block';
  }
 }
 setTone(content,markTone);
 // Cut the photography around the copy that was actually set. This is the
 // interlock the reference uses; before it, imagery was pulled clear of the
 // copy instead, which separated type and photography that should mesh.
 // Same gate as finishedHero. asset.signature only says "this board carried
 // SOME signature device", and the corpus holds ten of them of which exactly one
 // is a notch. This renderer builds variants 2 and 3, so leaving it on the
 // boolean cut a stepped crop into every grounded paid social whatever its
 // reference actually uses -- SC26_0021's device is paired-marks.
 const device=bundle&&bundle.rv?bundle.rv.device:'none';
 if(replay&&bundle&&bundle.match&&bundle.match.asset.signature&&device!=='stepped-notch'){
  const note='Signature device: '+bundle.match.campaign+' uses a '+device+' device on its '
   +bundle.match.asset.type+', which the renderer does not build yet; composed without it '
   +'rather than substituting a stepped notch.';
  recordUnmet(`${s.degree} / ${s.recipe} / ${Math.round(w)}x${Math.round(h)}`,[note]);
 }
 if(replay&&bundle&&bundle.match&&bundle.match.asset.signature&&device==='stepped-notch'){
  const fb=n.absoluteBoundingBox;
  const lines=(content.findAll(q=>q.type==='TEXT') as TextNode[]).map(q=>{
   const k=q.absoluteRenderBounds??q.absoluteBoundingBox;
   return k&&fb?{x:k.x-fb.x,y:k.y-fb.y,width:k.width,height:k.height}:null;
  }).filter((l):l is {x:number;y:number;width:number;height:number}=>!!l);
  const dev=bundle.match.direction.signatureDevice;
  const cut=notchAroundCopy(n,lines,{side:(bundle.match.asset.copy?.align==='right')?'right':'left',
   // Only an outline device supplies a border. A band or a colour mark does not,
   // and passing its null through left createVector's default black stroke.
   stroke:dev&&dev.path&&dev.path.length?dev.strokeColor:null,
   strokeW:dev&&dev.path&&dev.path.length?dev.strokeW:null,
   radius:dev&&dev.cornerRadius!==undefined?dev.cornerRadius:null});
  if(cut)n.setSharedPluginData('sacCampaign','notched',JSON.stringify({photos:cut,lines:lines.length}));
 }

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
 // Under a reference the guide's recipe was not used, so its unmet requests
 // describe a composition that never ran. Reporting them buries the real ones.
 if(unmet.length&&!replay)recordUnmet(asset,unmet);
 // The lockup's own proportions, not the guide's recipe, are what hold the offer
 // short of the measured cap, so this is reported under a reference too.
 if(capNote)recordUnmet(asset,[capNote]);
 // A named sale's limitation is the lockup's, not the recipe's, so it is
 // reported under a reference too. Nothing here sets or reads a font size, so
 // the measured target is reported and no verdict is passed on what the lockup
 // gives the supporting slot; finished-render measures that where it can.
 if(lead)recordUnmet(asset,[...lead.notes,`sale name leads: the offer is in the ${lead.support} slot, which published named sales set at ${Math.round(lead.supportRatio*100)}% of the leading line; Offer/Lockup fixes that size and it is not measured on this path`]);
 if(signature){const logo=await instance(n,P('Brand/Logo',{Tone:s.foreground==='cream'?'Cream':'Ink',Size:'Small'}),w*.75,h*.95,w*.20,h*.045,true);logo.name='SAC / Paid social signature';}
 n.setSharedPluginData('sacCampaign','exploration',JSON.stringify(s));return n;
}
