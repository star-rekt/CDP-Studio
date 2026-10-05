import {explorationHero,briefSaleName} from './exploration-render';
import type {Plan,Asset,Module} from '../campaign/planner';
import {selectedRegions,finishedChoice} from '../campaign/finished-layout';
import {categorySource,finishedCopy} from '../library/finished-contract';
import {finishedInstance,roles,oneRole,bindCopy,setReferenceText,type FinishedPack} from '../library/finished';
import {C,P,frame,stack,label,paint,rect,getHash,instance,setTone} from './canvas';
import {logo,cta} from './assets';
import {assetKey,focalCrop,CROP_DEFAULT,type CropRequest} from '../campaign/media';
import {grounding,elementsFromSpec,elementsFromAsset} from '../campaign/grounding';
import {leadPlan,applyLead,type LeadPlan} from '../campaign/lead-copy';
import {groundedRegions,layoutFromVariables,regionsFromReference,replayElements,type ReplayElement} from '../campaign/exploration';
import {replayOnto,notchAroundCopy} from './replay';
import {referencePaints} from '../library/reference-paints';
import {offerScale} from './offer-scale';
/** Which finished recipe a measured archetype composes as. 0 EditorialCollage,
 *  1 PhotoDisplay (full-bleed photograph behind the copy), 2 PhotoTicket. */
const archetypeDirection=(a:string):0|1|2=>
 /collage/.test(a)?0:/full-bleed|band/.test(a)?1:/saturated|flat-field/.test(a)?2:1;
import gallery from '../config/gallery.json';
import {galleryHash} from '../library/gallery-source';

function imagePaints(pack:FinishedPack,key:string):readonly Paint[]{
 const m=pack.masters.get(key);if(!m)throw Error('Missing reference paint '+key);
 for(const n of [m,...m.findAll(()=>true)])if('fills'in n&&Array.isArray(n.fills)&&n.fills.some(p=>p.type==='IMAGE'))return n.fills;
 throw Error('Reference image paint missing: '+key);
}
async function photograph(parent:FrameNode,pack:FinishedPack,key:string,plan:Plan,v:number,x:number,y:number,w:number,h:number,override=true,crop:CropRequest=CROP_DEFAULT){
 const n=rect(parent,'Reference photography / '+key,x,y,w,h);let fills=imagePaints(pack,key);
 const id=plan.styles[v].imageId,meta=gallery.images.find(i=>i.id===id);
 if(override&&plan.fields.referenceImagery===false&&meta){
  fills=[{type:'IMAGE',imageHash:await galleryHash(id),scaleMode:'CROP',imageTransform:focalCrop(meta.width,meta.height,w,h,crop.focus==='centre'?{x:.5,y:.5}:meta.focalPoint,crop.zoom)}];
 }else{
  const adjusted=await referencePaints(fills,w,h,async hash=>{
   if(!pack.imageSizes)pack.imageSizes=new Map();
   if(!pack.imageSizes.has(hash))pack.imageSizes.set(hash,(async()=>{
    const img=figma.getImageByHash(hash);if(!img)throw Error('Reference image metadata unavailable');
    return img.getSizeAsync();
   })().catch(()=>null));
   const size=await pack.imageSizes.get(hash);if(!size)throw Error('Reference image dimensions unavailable');return size;
  },crop);
  fills=adjusted.fills;
  if(adjusted.fallbackHashes.length){const warning='Reference photo '+key+': native aspect-preserving fill used because image dimensions were unavailable. Review its crop.';if(!pack.warnings.includes(warning))pack.warnings.push(warning);}

 }
 n.fills=JSON.parse(JSON.stringify(fills));return n;
}
function fit(copy:FrameNode,x:number,y:number,w:number,h?:number){const scale=h?Math.min(w/copy.width,h/copy.height):w/copy.width;copy.rescale(scale);copy.x=x+(w-copy.width)/2;copy.y=y;return copy;}
function textureSurface(parent:FrameNode,pack:FinishedPack,key:string,w:number,h:number){
 const clip=frame(parent,'Reference texture / '+key,w,h);clip.clipsContent=true;clip.fills=[];
 const n=finishedInstance(pack,clip,key);n.rescale(Math.max(w/n.width,h/n.height));n.x=(w-n.width)/2;n.y=(h-n.height)/2;return clip;
}


/** Holds the demoted offer within the dominance published named sales show. It
 *  only ever reduces: these lockups place their lines absolutely, so enlarging
 *  one would run it into the next. Where the measured ratio wants the offer
 *  LARGER than the lockup sets it, that is said rather than forced. */
function capSupport(lockup:FrameNode,lead:LeadPlan,warnings:string[]){
 const note=(text:string)=>{if(!warnings.includes(text))warnings.push(text);};
 for(const text of lead.notes)note(text);
 if(!lead.support)return;
 const l=roles(lockup,lead.lead)[0],s=roles(lockup,lead.support)[0];
 if(!l||!s||l.type!=='TEXT'||s.type!=='TEXT'||typeof l.fontSize!=='number'||typeof s.fontSize!=='number')return;
 const want=l.fontSize*lead.supportRatio;
 if(s.fontSize>want)s.fontSize=want;
 else note('Named sale: published work sets the offer at '+Math.round(lead.supportRatio*100)+'% of the sale name, and this lockup fixes its '+lead.support+' role smaller than that. The offer reads as support but quieter than the reference.');
}
export async function finishedHero(parent:FrameNode,pack:FinishedPack,plan:Plan,phase:string,v:number,w:number,h:number,signature=false){
 const selection=plan.exploration[v];
 if(selection.level>1)return explorationHero(parent,plan,phase,v,w,h,(target,key,b,crop)=>photograph(target,pack,key,plan,v,b.x,b.y,b.width,b.height,true,crop),signature);
 // A measured reference chooses the recipe and the regions. Without one the
 // seeded selection runs exactly as before.
 const g=grounding(),bundle=g.grounded?g.bundles(plan.exploration.length,[w,h])[v]:undefined;
 const direction=bundle?archetypeDirection(bundle.archetype):selection.reference;
 const n=frame(parent,bundle?'Reference '+bundle.archetype+' · '+(bundle.referenceName??bundle.reference):'Finished hero / '+plan.alternatives[v],w,h);n.clipsContent=true;
 if(bundle)n.setSharedPluginData('sacCampaign','groundedIn',JSON.stringify({
  reference:bundle.reference,name:bundle.referenceName,archetype:bundle.archetype,
  copySide:bundle.copySide,capHeight:bundle.capHeight,boards:bundle.boards,notes:bundle.notes,
   // The design variables this variant was built from, and which of them it
   // moved away from the reference. A designer can read these off the frame and
   // see WHY two variants differ, instead of guessing.
   rv:bundle.rv,rvMoved:bundle.rvMoved}));
 const copy=finishedCopy(plan.fields.offer,plan.fields.code,phase),choice=finishedChoice(plan.styleSeed,v),
  // Variables first: the reference's own rectangles. The archetype table is the
  // fallback for a reference too thin to have supplied any.
  built=bundle&&bundle.vars&&(bundle.vars.typeBlock||bundle.vars.photos.length)
   ?layoutFromVariables(bundle.vars,bundle.refAspect,w,h)
   // vars is the LIVE board measurement and is null without a Figma token, which
   // sent every token-less build to a hardcoded copy box. rv carries the same
   // information from the bundled dissection, moved for this variant.
   :bundle&&bundle.rv?regionsFromReference(bundle.rv,w,h):undefined,
  boxes=built??(bundle?groundedRegions(bundle.archetype,bundle.copySide,w,h):selectedRegions(direction,w,h,plan.styleSeed)),
  mobile=w<600;
 if(built)n.setSharedPluginData('sacCampaign','layoutFrom',JSON.stringify({
  board:bundle!.sourceBoard,tiles:built.photos.length,reflowed:built.reflowed,note:built.note??null}));
 // With a reference's elements in hand, draw those. Nothing below chooses a
 // treatment: the board's own outlines, fills and borders are reproduced.
 // A cached interpretation names each element's role, so a texture is never
 // drawn as a photograph. It outranks the scraper; the scraper is the
 // fallback for a reference nobody has interpreted yet.
 // Asset type first: a dissected asset of the SAME TYPE as this frame.
 // Then the flat spec, which selects by shape. Then the scraper.
 const els=bundle&&bundle.match?elementsFromAsset(bundle.match,w,h)
  :bundle&&bundle.spec?elementsFromSpec(bundle.spec,w,h)
  :bundle&&bundle.vars&&bundle.vars.elements&&bundle.vars.elements.length
  ?replayElements(bundle.vars.elements,w,h):null;
 let copyHost:ReplayElement|undefined;
 if(els){
  const played=await replayOnto(n,els,async(box,i)=>
   photograph(n,pack,'Photo/Collage'+((i+choice.photoOffset)%4+1),plan,v,box.x,box.y,box.width,box.height));
  copyHost=played.copyHost;
  n.setSharedPluginData('sacCampaign','replay',JSON.stringify({
   board:bundle!.sourceBoard,elements:played.drawn,
   outlined:els.filter(e=>e.strokeColor).length,
   images:els.filter(e=>e.fill==='image').length,skipped:played.skipped,
   assetType:bundle!.match?bundle!.match.asset.type:null,
   matchedBy:bundle!.match?bundle!.match.matchedBy:null,
   matchNote:bundle!.match?bundle!.match.note??null:null}));
 }
 else if(direction===0){textureSurface(n,pack,choice.texture,w,h);for(const [i,b]of boxes.photos.entries()){const p=await photograph(n,pack,'Photo/Collage'+((i+choice.photoOffset)%4+1),plan,v,b.x,b.y,b.width,b.height);p.cornerRadius=grounding().photoRadius(b.width,b.height).value;}}
 else{await photograph(n,pack,direction===1?'Background/Photo':'Background/Ticket',plan,v,0,0,w,h);const shade=rect(n,'Contrast / offer region',0,0,w,h,C.ink);shade.opacity=direction===1?.13:.08;}
 // Inset so type does not sit on the outline of the field it is placed in.
 const ma=bundle&&bundle.match&&bundle.match.asset.copy;
 const sc=ma?{rect:ma.rect,tone:ma.tone,align:ma.align,capHeight:ma.capHeight}
  :bundle&&bundle.spec&&bundle.spec.copy;
 const tb=sc?{x:sc.rect[0],y:sc.rect[1],w:sc.rect[2],h:sc.rect[3]}
  :bundle&&bundle.vars&&bundle.vars.typeBlock;
 const inset=copyHost?Math.max(8,copyHost.box.width*.055):0;
 const target=tb?{x:tb.x*w,y:tb.y*h,width:tb.w*w,height:tb.h*h}
  :copyHost?{x:copyHost.box.x+inset,y:copyHost.box.y+inset,width:copyHost.box.width-inset*2,height:copyHost.box.height-inset*2}
  :boxes.copy;
 const lockupKey=['Copy/Collage','Copy/Display','Copy/Ticket'][direction];
 const lockup=finishedInstance(pack,n,lockupKey);
 // On a named sale the brief says the sale name leads. The name takes the
 // lockup's dominant role and the offer drops to the supporting one the role
 // map names; with the offer leading, applyLead passes the values through.
 const lead=leadPlan(grounding().leadsWith,lockupKey,briefSaleName(plan.fields));
 bindCopy(lockup,applyLead({offer:direction===1?copy.offer:direction===2?'EXTRA\n'+copy.offer:copy.fullOffer,coupon:copy.coupon,prefix:copy.prefix,urgency:copy.urgency,cta:'Shop Now'},lead,copy.fullOffer));
 if(lead)capSupport(lockup,lead,pack.warnings);
 // The caption is built BEFORE the lockup is fitted, because its own height is
 // the only honest reserve. The measured block already contains the caption's
 // content -- the dissections record copy.stack as the whole stack, urgency,
 // offer, code, CTA -- and the old ladder's caption terms (105 desktop, +86 for
 // a display board) deducted it a second time, fitting the lockup into a median
 // 68% of the authored block and 15% at worst. The caption is set INSIDE the
 // measured block rather than beneath it, so a reserve is still taken; it is now
 // what the caption measures instead of an invented figure. The ladder's third
 // term is a different thing and is kept below: the signature sits outside the
 // block, so nothing the caption measures covers it.
 const caption=stack(n,'Offer scope and dates',target.width,mobile?4:10);
 label(caption,'Qualifier',plan.fields.qualifier,target.width,mobile?14:24,'Bold',direction===0?C.ink:C.white,direction===0?'LEFT':'CENTER');
 label(caption,'Dates',plan.fields.dates,target.width,mobile?12:20,'Regular',direction===0?C.ink:C.white,direction===0?'LEFT':'CENTER');
 if(direction===1)await cta(caption,plan.fields.cta,target.width,mobile,'Orange');
 const gap=mobile?8:16,captionH=caption.height+gap;
 // The measured margin states how close to the frame edge this campaign sets
 // type. Without one the frame edge itself is the bound.
 const edge=(bundle&&bundle.margin?bundle.margin:0)*w;
 // The signature is NOT caption content: it is placed against the frame bottom
 // further down, outside the measured copy block, so the caption's own height
 // does not cover it. Its band is reserved from the SAME figures that place it,
 // so the two cannot drift -- without the reserve the dates and CTA land on top
 // of it, and on paid social that is also where Meta's chrome sits.
 const sigH=h*.07,sigInset=h*.025,sigBand=signature?sigH+sigInset+gap:0;
 // The copy may leave neither the measured block nor the signature band nor the
 // measured margin, whichever comes first. One floor for the fit AND for the
 // cap-height correction below, so the correction cannot undo it.
 const floor=Math.min(target.y+target.height,h-sigBand,h-edge);
 fit(lockup,target.x,target.y,target.width,Math.max(50,floor-target.y-captionH));
 // One alignment rule, applied after the fit AND after the cap-height rescale
 // below, which used to re-centre and undo it. fit() centres horizontally; a
 // reference's type block is set flush and the caption below it is already
 // flush, so centring split the copy in two.
 const centred=!bundle||!!(ma&&ma.align==='centre');
 const place=()=>{lockup.x=centred?target.x+(target.width-lockup.width)/2:target.x;};
 place();
 // Offer scale is the loudest difference between a generated board and a
 // published one, and it is the value a reference states most precisely. The
 // live board measurement is preferred; the dissection's own capHeight is the
 // fallback, so a pasted reference answered from the bundled dissections -- the
 // normal case, with no Figma token -- still sets type scale. Bounded by the
 // same floor and block the fit used, so it reduces an overshoot to the measured
 // cap and REPORTS a shortfall; it cannot buy room by leaving the block.
 // rv.capHeight leads: it is the reference's own measured cap height MOVED
 // along the declared axis for this variant, so three variants differ in offer
 // scale instead of being three copies of one number. Variant 0 is the
 // reference unmoved, so the grounded truth is still on the page. The live
 // board measurement and the dissection's raw value remain the fallbacks.
 const capRatio=bundle?(bundle.rv?bundle.rv.capHeight:null)||bundle.capHeight||(sc?sc.capHeight:null):null;
 if(capRatio){
  const offer=roles(lockup,'offer')[0] as (SceneNode&{absoluteRenderBounds?:Rect|null;absoluteBoundingBox?:Rect|null})|undefined;
  const render=offer?offer.absoluteRenderBounds??null:null,ink=render??(offer?offer.absoluteBoundingBox??null:null);
  if(ink&&ink.height>1){
   const s=offerScale({capRatio,frameH:h,ink:ink.height,fromRenderBounds:!!render,
    maxW:target.width,maxH:Math.max(0,floor-lockup.y-captionH),lockupW:lockup.width,lockupH:lockup.height});
   if(s.applied>.05&&Math.abs(s.applied-1)>.02){lockup.rescale(s.applied);place();lockup.y=target.y;}
   // Said rather than forced, as capSupport does: the lockup places its lines
   // absolutely, so where its own proportions stop the offer short of the
   // measured cap that is reported.
   if(s.clipped){const note='Offer scale: this reference sets the offer cap at '+Math.round(capRatio*1000)/10+'% of frame height and the lockup reaches '+Math.round(s.applied*ink.height/s.want*100)+'% of that before the measured copy block bounds it.';
    if(!pack.warnings.includes(note))pack.warnings.push(note);}
  }
 }
 caption.x=target.x;caption.y=lockup.y+lockup.height+gap;
 if(direction===2){const urgency=label(n,'Urgency',copy.urgency,w-(mobile?32:96),mobile?18:42,'ExtraBold',C.white,'CENTER');urgency.x=mobile?16:48;urgency.y=mobile?18:40;}
 // Cut the photography around the copy that was set. finishedHero builds the
 // level-1 boards and had no notch at all, so a third of every run kept
 // imagery sitting over the type.
 // The device has to be the one the reference actually uses. asset.signature
 // only says "this board carried SOME signature device", and the corpus holds
 // ten different ones of which exactly one is a notch -- so keying the
 // staircase on the boolean cut a stepped crop into 19 of 22 signature-bearing
 // social assets whose reference is an accent band, paired marks, a colour
 // panel, a logo strip, an outlined name, large type or layered photographs.
 const device=bundle&&bundle.rv?bundle.rv.device:'none';
 if(els&&bundle&&bundle.match&&bundle.match.asset.signature&&device!=='stepped-notch'){
  // Named, not silently skipped: the reference carries a device the renderer
  // does not build, and that is a capability gap worth seeing in the report.
  const note='Signature device: '+bundle!.match!.campaign+' uses a '+device
   +' device on its '+bundle!.match!.asset.type+', which the renderer does not build yet; '
   +'the board is composed without it rather than substituting a stepped notch.';
  if(!pack.warnings.includes(note))pack.warnings.push(note);
 }
 if(els&&bundle&&bundle.match&&bundle.match.asset.signature&&device==='stepped-notch'){
  const fb=n.absoluteBoundingBox;
  const lines=([lockup,caption] as SceneNode[]).flatMap(root=>
   ('findAll'in root?(root as FrameNode).findAll(q=>q.type==='TEXT') as TextNode[]:[]))
   .map(q=>{const k=q.absoluteRenderBounds??q.absoluteBoundingBox;
    return k&&fb?{x:k.x-fb.x,y:k.y-fb.y,width:k.width,height:k.height}:null;})
   .filter((l):l is {x:number;y:number;width:number;height:number}=>!!l);
  const dev=bundle.match.direction.signatureDevice;
  const cut=notchAroundCopy(n,lines,{side:(ma&&ma.align==='right')?'right':'left',
   stroke:dev&&dev.path&&dev.path.length?dev.strokeColor:null,
   strokeW:dev&&dev.path&&dev.path.length?dev.strokeW:null,
   radius:dev&&dev.cornerRadius!==undefined?dev.cornerRadius:null});
  if(cut)n.setSharedPluginData('sacCampaign','notched',JSON.stringify({photos:cut,lines:lines.length}));
 }
 if(signature){const brand=finishedInstance(pack,n,'Brand/Signature');brand.rescale(Math.min(w*.24/brand.width,sigH/brand.height));brand.x=(w-brand.width)/2;brand.y=h-brand.height-sigInset;if(direction===0)for(const t of brand.findAll(c=>'fills'in c)){const shape=t as GeometryMixin;if(Array.isArray(shape.fills))shape.fills=shape.fills.map(p=>p.type==='SOLID'?paint(C.ink):p);}}
 n.setSharedPluginData('sacCampaign','exploration',JSON.stringify(selection));n.setPluginData('sac-finished-recipe',['EditorialCollage','PhotoDisplay','PhotoTicket'][direction]);return n;
}
export function finishedModuleHeader(parent:FrameNode,pack:FinishedPack,text:string,w:number){
 const n=frame(parent,'Finished module heading',w,w<600?65:159);textureSurface(n,pack,'Texture/Chalkboard',w,n.height);
 const t=label(n,'Module heading',text,w*.90,w<600?25:65,'Bold',C.white,'CENTER');t.x=w*.05;t.y=Math.max(8,(n.height-t.height)/2);return n;
}
function setImageRole(node:SceneNode,paints:readonly Paint[]){if(!('fills'in node))throw Error('Reference cutout slot has no fill');node.fills=JSON.parse(JSON.stringify(paints));}
export async function finishedCategory(parent:FrameNode,pack:FinishedPack,plan:Plan,title:string,v:number,w:number,h?:number){
 const selected=categorySource(title),custom=plan.fields.artwork?.[assetKey('category',title)];
 const mode=plan.fields.categoryTreatment==='Photo bands'?2:plan.fields.categoryTreatment==='Cutout grid'?1:finishedChoice(plan.styleSeed,v).categoryMode;
 const key=mode===0||!selected?'Category/Compact':mode===1||custom||!pack.masters.has('Category/BrushPhoto')?selected:'Category/BrushPhoto';
 const host=frame(parent,'Category / '+title+' / finished '+v,w,1,true);host.fills=[paint(C.white)];
 const n=finishedInstance(pack,host,key);
 bindCopy(n,{title,offer:key==='Category/Compact'?'EXTRA '+plan.fields.offer+' OFF':plan.fields.offer+' OFF',amount:plan.fields.offer.replace('%',''),prefix:'EXTRA',secondary:false,cta:'Shop Now'});
 const images=roles(n,'image');
 if(key==='Category/BrushPhoto'){
  // Photo cards are photographic layouts; uploaded merchandise is kept in cutout layouts.
  if(custom){n.remove();host.remove();return finishedCategory(parent,pack,plan,title,1,w,h);}
 }else if(images.length){
  if(custom){setImageRole(images[0],[{type:'IMAGE',imageHash:getHash(assetKey('category',title)+':'+custom.data,custom.data),scaleMode:'FIT'}]);for(const extra of images.slice(1))extra.visible=false;}
  else if(key==='Category/Compact'&&selected){const source=roles(pack.masters.get(selected)!,'image')[0];if(source&&'fills'in source&&Array.isArray(source.fills))setImageRole(images[0],source.fills.map(p=>p.type==='IMAGE'?{...p,scaleMode:'FIT' as const}:p));}
  else if(!selected){for(const image of images)image.visible=false;n.setPluginData('sac-unresolved','Category cutout required: '+title);}
 }
 if(key==='Category/BrushPhoto'){
  // Replace the source skier photo for non-snow categories where gallery evidence exists.
  const pursuit=/camp|hike/i.test(title)?'camp':/clothing|apparel/i.test(title)?'lifestyle':/foot/i.test(title)?'hike':'ski';
  const image=gallery.images.find(i=>i.pursuits.includes(pursuit));if(image)n.fills=[{type:'IMAGE',imageHash:await galleryHash(image.id),scaleMode:'FILL'}];
 }
 if(h){const footer=w<600?28:44;host.layoutMode='NONE';host.resize(w,h);host.clipsContent=true;fit(n,0,0,w,h-footer);n.y=(h-footer-n.height)/2;const t=label(host,'Coupon and dates',`${plan.fields.code} · ${plan.fields.dates}`,w-24,w<600?11:20,'Bold',C.ink,'CENTER');t.x=12;t.y=h-footer+(footer-t.height)/2;}else{n.rescale(w/n.width);host.resize(w,n.height);}
 return host;
}
/** Recombines the existing category merchandise slots instead of scaling a complete reference row into every format. */
export async function explorationCategory(parent:FrameNode,pack:FinishedPack,plan:Plan,title:string,v:number,w:number,h?:number,featured=false){
 const theme=plan.exploration[v];if(theme.level===1||plan.fields.categoryTreatment==='Photo bands')return finishedCategory(parent,pack,plan,title,v,w,h);
 const mobile=w<600,pad=w<220?12:mobile?20:32,horizontal=featured||(h!==undefined&&w/h>1.8);
 const height=h??(horizontal?Math.max(160,w*.37):w*.72+(w<220?110:170));
 const surface=theme.level===3?C[theme.surface]:C.white,ink=theme.level===3?C[theme.foreground]:C.ink;
 const n=frame(parent,'Category / '+title+' / '+theme.category,w,height);n.fills=[paint(surface)];n.clipsContent=true;
 const imageBox=horizontal?{x:pad,y:pad,width:w*.43-pad,height:height-pad*2}:{x:pad,y:pad,width:w-pad*2,height:height*.54-pad};
 const selected=categorySource(title),custom=plan.fields.artwork?.[assetKey('category',title)];
 let paints:readonly Paint[]|null=null;
 if(custom)paints=[{type:'IMAGE',imageHash:getHash(assetKey('category',title)+':'+custom.data,custom.data),scaleMode:'FIT'}];
 else if(selected){const slot=roles(pack.masters.get(selected)!,'image')[0];if(slot&&'fills'in slot&&Array.isArray(slot.fills))paints=slot.fills.filter(p=>p.type==='IMAGE'&&p.visible!==false).slice(-1).map(p=>({...p,scaleMode:'FIT' as const}));}
 if(paints?.length){const art=rect(n,'Merchandise / '+title,imageBox.x,imageBox.y,imageBox.width,imageBox.height);art.fills=JSON.parse(JSON.stringify(paints));}
 else{const note=label(n,'Image input required','Product imagery needed',imageBox.width,w<220?12:18,'Regular',ink,'CENTER');note.x=imageBox.x;note.y=imageBox.y+imageBox.height*.4;n.setPluginData('sac-unresolved','Category cutout required: '+title);}
 const cw=horizontal?w*.53-pad:w-pad*2,content=stack(n,'Category message / semantic group',cw,w<220?6:10);content.x=horizontal?w*.47:pad;content.y=horizontal?pad:height*.54+pad*.5;
 label(content,'Category title',title,cw,w<220?18:mobile?25:Math.min(48,w*.045),'ExtraBold',ink);
 label(content,'Category offer','EXTRA '+plan.fields.offer+' OFF',cw,w<220?13:mobile?17:28,'Bold',ink);
 if(theme.level===3){const line=frame(content,'Graphic / emphasizes category',cw,w<220?5:9);line.fills=[];const rule=await instance(line,P(theme.line),0,0,cw*.8,line.height);setTone(rule,theme.foreground==='cream'?'Cream':'Ink');}
 label(content,'Category CTA','Shop Now',cw,w<220?13:mobile?16:23,'Bold',ink);
 if(h)label(content,'Coupon and dates',plan.fields.code+' · '+plan.fields.dates,cw,w<220?10:mobile?12:20,'Regular',ink);
 if(!h&&!horizontal)n.resize(w,Math.max(height,content.y+content.height+pad));
 else{const available=height-content.y-pad;if(content.height>available)content.rescale(available/content.height);if(horizontal)content.y=(height-content.height)/2;}
 n.setSharedPluginData('sacCampaign','exploration',JSON.stringify(theme));return n;
}
export async function finishedBrands(parent:FrameNode,pack:FinishedPack,plan:Plan,m:Module,v:number,w:number){
 const photo=plan.exploration[v].brandPhoto;
 const n=stack(parent,m.label+' / finished brand cards',w,w<600?16:32,w<600?20:48);n.fills=[paint(C.white)];const inner=w-n.paddingLeft*2,cols=photo?2:1,gap=w<600?12:32,cw=(inner-gap*(cols-1))/cols;
 for(let i=0;i<m.items.length;i+=cols){const row=frame(n,'Brand row',inner,1,true);row.fills=[];row.layoutMode='HORIZONTAL';row.primaryAxisSizingMode='FIXED';row.counterAxisSizingMode='AUTO';row.itemSpacing=gap;
  for(let j=0;j<cols&&i+j<m.items.length;j++){
   const name=m.items[i+j],card=finishedInstance(pack,row,photo?'Brand/Photo':'Brand/Split');
   bindCopy(card,{offer:/no\s*%/i.test(m.label)?false:'EXTRA '+plan.fields.offer+' OFF',cta:'Shop Now'});
   const old=oneRole(card,'logo'),p=old.parent as FrameNode,x=old.x,y=old.y,bw=old.width,bh=old.height;old.remove();
   await logo(p,plan,name,x,y,bw,bh,photo?C.ink:C.white);card.rescale(cw/card.width);card.name='Brand / '+name+' / finished card';
  }
 }return n;
}
export function finishedCompact(parent:FrameNode,pack:FinishedPack,plan:Plan,a:Pick<Asset,'placement'|'phase'|'width'|'height'>,v=0){
 const n=finishedInstance(pack,parent,a.placement==='GT'?'Site/GT':'Site/CB'),copy=oneRole(n,'copy');if(copy.type!=='TEXT')throw Error('Invalid compact copy');
 const phase=finishedCopy(plan.fields.offer,plan.fields.code,a.phase).urgency;
 setReferenceText(copy,`${phase} · Extra ${plan.fields.offer} Off ${plan.fields.qualifier}\n${plan.fields.code} · ${plan.fields.dates} · ${plan.fields.cta}`);
 n.resize(a.width,a.height);n.primaryAxisSizingMode='FIXED';n.counterAxisSizingMode='FIXED';n.primaryAxisAlignItems='CENTER';n.counterAxisAlignItems='CENTER';
 n.paddingLeft=n.paddingRight=a.width<600?16:32;n.paddingTop=n.paddingBottom=a.height<100?4:12;n.itemSpacing=a.width<600?12:32;
 copy.fontSize=a.height<100?Math.min(16,a.width<600?12:16):a.width<600?15:32;copy.resize(Math.max(60,a.width-(a.placement==='GT'?120:64)),1);copy.textAutoResize='HEIGHT';copy.textAlignHorizontal='CENTER';
 for(const child of n.children)if(child.name==='Carousel Dots'&&a.height<140)child.visible=false;
 for(const child of n.children)if(child.type==='VECTOR')child.rescale(Math.min(1,(a.height<80?12:24)/child.height));
 if(v>0){const theme=plan.exploration[v],color=theme.level===2?C.cream:C[theme.surface],ink=theme.level===2?C.ink:C[theme.foreground];n.fills=[paint(color)];copy.fills=[paint(ink)];for(const child of n.children)if(child.type==='VECTOR')child.fills=[paint(ink)];}
 n.name=a.placement==='GT'?'Global Text (GT) / finished reference':'Campaign Banner / finished reference';return n;
}
export async function finishedHome(parent:FrameNode,pack:FinishedPack,plan:Plan,a:Asset,v:number){
 const n=finishedInstance(pack,parent,a.viewport==='Desktop'?'Home/Desktop':'Home/Mobile');
 const replace=async(role:string,create:(p:FrameNode,old:SceneNode)=>Promise<FrameNode>|FrameNode)=>{const old=oneRole(n,role),p=old.parent as FrameNode,i=p.children.indexOf(old),replacement=await create(p,old);p.insertChild(i,replacement);old.remove();};
 await replace('hero',(p,old)=>finishedHero(p,pack,plan,a.phase,v,old.width,old.width<600&&v>0?Math.max(old.height,v===2?640:520):old.height));
 for(const [role,placement]of [['announcement','GT'],['clearance','CB']] as const){const requested=plan.assets.find(x=>!x.preview&&x.placement===placement&&x.phase===a.phase)??(/^(Unspecified|Campaign)$/.test(a.phase)?plan.assets.find(x=>!x.preview&&x.placement===placement&&x.phase==='Launch'):undefined);if(requested)await replace(role,(p,old)=>finishedCompact(p,pack,plan,{...requested,width:old.width,height:Math.max(old.height,placement==='GT'?64:90)},v));}
 n.name='Homepage / '+a.viewport+' / '+a.phase+' / reference context';return n;
}
export async function finishedSupport(parent:FrameNode,plan:Plan,m:Module,w:number){
 const n=stack(parent,'Hero / support and CTA',w,w<600?16:32,w<600?24:64);n.fills=[paint(C.white)];n.counterAxisAlignItems='CENTER';
 if(m.support)label(n,'Support',m.support,w-n.paddingLeft*2,w<600?17:32,'Regular',C.ink,'CENTER');
 await cta(n,m.cta||plan.fields.cta,w-n.paddingLeft*2,w<600);return n;
}
