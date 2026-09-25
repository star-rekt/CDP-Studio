import {referencePaints} from '../library/reference-paints';
import type {Plan,Asset,Module} from '../campaign/planner';
import {selectedRegions,finishedChoice} from '../campaign/finished-layout';
import {categorySource,finishedCopy} from '../library/finished-contract';
import {finishedInstance,roles,oneRole,bindCopy,setReferenceText,type FinishedPack} from '../library/finished';
import {C,frame,stack,label,paint,rect,getHash} from './canvas';
import {logo,cta} from './assets';
import {assetKey,focalCrop} from '../campaign/media';
import gallery from '../config/gallery.json';
import bytes from '../config/image-bytes.json';

function imagePaints(pack:FinishedPack,key:string):readonly Paint[]{
 const m=pack.masters.get(key);if(!m)throw Error('Missing reference paint '+key);
 for(const n of [m,...m.findAll(()=>true)])if('fills'in n&&Array.isArray(n.fills)&&n.fills.some(p=>p.type==='IMAGE'))return n.fills;
 throw Error('Reference image paint missing: '+key);
}
async function photograph(parent:FrameNode,pack:FinishedPack,key:string,plan:Plan,v:number,x:number,y:number,w:number,h:number,override=true){
 const n=rect(parent,'Reference photography / '+key,x,y,w,h);let fills=imagePaints(pack,key);
 const id=plan.styles[v].imageId,meta=gallery.images.find(i=>i.id===id);
 if(override&&plan.fields.referenceImagery===false&&meta){
  fills=[{type:'IMAGE',imageHash:getHash(id,(bytes as Record<string,string>)[id]),scaleMode:'CROP',imageTransform:focalCrop(meta.width,meta.height,w,h,plan.fields.focalPoints?.[id]??meta.focalPoint)}];
 }else{
  const adjusted=await referencePaints(fills,w,h,async hash=>{
   if(!pack.imageSizes)pack.imageSizes=new Map();
   if(!pack.imageSizes.has(hash))pack.imageSizes.set(hash,(async()=>{
    const img=figma.getImageByHash(hash);if(!img)throw Error('Reference image metadata unavailable');
    return img.getSizeAsync();
   })().catch(()=>null));
   const size=await pack.imageSizes.get(hash);if(!size)throw Error('Reference image dimensions unavailable');return size;
  });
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
export async function finishedHero(parent:FrameNode,pack:FinishedPack,plan:Plan,phase:string,v:number,w:number,h:number,signature=false){
 const n=frame(parent,'Finished hero / '+plan.alternatives[v],w,h);n.clipsContent=true;
 const copy=finishedCopy(plan.fields.offer,plan.fields.code,phase),choice=finishedChoice(plan.styleSeed,v),boxes=selectedRegions(v,w,h,plan.styleSeed),mobile=w<600;
 if(v===0){textureSurface(n,pack,choice.texture,w,h);for(const [i,b]of boxes.photos.entries()){const p=await photograph(n,pack,'Photo/Collage'+((i+choice.photoOffset)%4+1),plan,v,b.x,b.y,b.width,b.height);p.cornerRadius=mobile?5:14;}}
 else{await photograph(n,pack,v===1?'Background/Photo':'Background/Ticket',plan,v,0,0,w,h);const shade=rect(n,'Contrast / offer region',0,0,w,h,C.ink);shade.opacity=v===1?.13:.08;}
 const target=boxes.copy,lockup=finishedInstance(pack,n,['Copy/Collage','Copy/Display','Copy/Ticket'][v]);
 bindCopy(lockup,{offer:v===1?copy.offer:v===2?'EXTRA\n'+copy.offer:copy.fullOffer,coupon:copy.coupon,prefix:copy.prefix,urgency:copy.urgency,cta:'Shop Now'});
 const captionH=(mobile?58:105)+(v===1?(mobile?52:86):0)+(signature?(mobile?45:100):0);
 fit(lockup,target.x,target.y,target.width,Math.max(50,target.height-captionH));
 const caption=stack(n,'Offer scope and dates',target.width,mobile?4:10);caption.x=target.x;caption.y=lockup.y+lockup.height+(mobile?8:16);
 label(caption,'Qualifier',plan.fields.qualifier,target.width,mobile?14:24,'Bold',v===0?C.ink:C.white,v===0?'LEFT':'CENTER');
 label(caption,'Dates',plan.fields.dates,target.width,mobile?12:20,'Regular',v===0?C.ink:C.white,v===0?'LEFT':'CENTER');
 if(v===1)await cta(caption,plan.fields.cta,target.width,mobile,'Orange');
 if(v===2){const urgency=label(n,'Urgency',copy.urgency,w-(mobile?32:96),mobile?18:42,'ExtraBold',C.white,'CENTER');urgency.x=mobile?16:48;urgency.y=mobile?18:40;}
 if(signature){const brand=finishedInstance(pack,n,'Brand/Signature');brand.rescale(Math.min(w*.24/brand.width,h*.07/brand.height));brand.x=(w-brand.width)/2;brand.y=h-brand.height-h*.025;if(v===0)for(const t of brand.findAll(c=>'fills'in c)){const shape=t as GeometryMixin;if(Array.isArray(shape.fills))shape.fills=shape.fills.map(p=>p.type==='SOLID'?paint(C.ink):p);}}
 n.setPluginData('sac-finished-recipe',['EditorialCollage','PhotoDisplay','PhotoTicket'][v]);return n;
}
export function finishedModuleHeader(parent:FrameNode,pack:FinishedPack,text:string,w:number){
 const n=frame(parent,'Finished module heading',w,w<600?65:159);textureSurface(n,pack,'Texture/Chalkboard',w,n.height);
 const t=label(n,'Module heading',text,w*.90,w<600?25:65,'Bold',C.white,'CENTER');t.x=w*.05;t.y=Math.max(8,(n.height-t.height)/2);return n;
}
function setImageRole(node:SceneNode,paints:readonly Paint[]){if(!('fills'in node))throw Error('Reference cutout slot has no fill');node.fills=JSON.parse(JSON.stringify(paints));}
export async function finishedCategory(parent:FrameNode,pack:FinishedPack,plan:Plan,title:string,v:number,w:number,h?:number){
 const selected=categorySource(title),custom=plan.fields.artwork?.[assetKey('category',title)];
 const mode=finishedChoice(plan.styleSeed,v).categoryMode;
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
  const image=gallery.images.find(i=>i.pursuits.includes(pursuit));if(image)n.fills=[{type:'IMAGE',imageHash:getHash(image.id,(bytes as Record<string,string>)[image.id]),scaleMode:'FILL'}];
 }
 if(h){const footer=w<600?28:44;host.layoutMode='NONE';host.resize(w,h);host.clipsContent=true;fit(n,0,0,w,h-footer);n.y=(h-footer-n.height)/2;const t=label(host,'Coupon and dates',`${plan.fields.code} · ${plan.fields.dates}`,w-24,w<600?11:20,'Bold',C.ink,'CENTER');t.x=12;t.y=h-footer+(footer-t.height)/2;}else{n.rescale(w/n.width);host.resize(w,n.height);}
 return host;
}
export async function finishedBrands(parent:FrameNode,pack:FinishedPack,plan:Plan,m:Module,v:number,w:number){
 const photo=finishedChoice(plan.styleSeed,v).brandPhoto;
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
export function finishedCompact(parent:FrameNode,pack:FinishedPack,plan:Plan,a:Pick<Asset,'placement'|'phase'|'width'|'height'>){
 const n=finishedInstance(pack,parent,a.placement==='GT'?'Site/GT':'Site/CB'),copy=oneRole(n,'copy');if(copy.type!=='TEXT')throw Error('Invalid compact copy');
 const phase=finishedCopy(plan.fields.offer,plan.fields.code,a.phase).urgency;
 setReferenceText(copy,`${phase} · Extra ${plan.fields.offer} Off ${plan.fields.qualifier}\n${plan.fields.code} · ${plan.fields.dates} · ${plan.fields.cta}`);
 n.resize(a.width,a.height);n.primaryAxisSizingMode='FIXED';n.counterAxisSizingMode='FIXED';n.primaryAxisAlignItems='CENTER';n.counterAxisAlignItems='CENTER';
 n.paddingLeft=n.paddingRight=a.width<600?16:32;n.paddingTop=n.paddingBottom=a.height<100?4:12;n.itemSpacing=a.width<600?12:32;
 copy.fontSize=a.height<100?Math.min(16,a.width<600?12:16):a.width<600?15:32;copy.resize(Math.max(60,a.width-(a.placement==='GT'?120:64)),1);copy.textAutoResize='HEIGHT';copy.textAlignHorizontal='CENTER';
 for(const child of n.children)if(child.name==='Carousel Dots'&&a.height<140)child.visible=false;
 for(const child of n.children)if(child.type==='VECTOR')child.rescale(Math.min(1,(a.height<80?12:24)/child.height));
 n.name=a.placement==='GT'?'Global Text (GT) / finished reference':'Campaign Banner / finished reference';return n;
}
export async function finishedHome(parent:FrameNode,pack:FinishedPack,plan:Plan,a:Asset,v:number){
 const n=finishedInstance(pack,parent,a.viewport==='Desktop'?'Home/Desktop':'Home/Mobile');
 const replace=async(role:string,create:(p:FrameNode,old:SceneNode)=>Promise<FrameNode>|FrameNode)=>{const old=oneRole(n,role),p=old.parent as FrameNode,i=p.children.indexOf(old),replacement=await create(p,old);p.insertChild(i,replacement);old.remove();};
 await replace('hero',(p,old)=>finishedHero(p,pack,plan,a.phase,v,old.width,old.height));
 for(const [role,placement]of [['announcement','GT'],['clearance','CB']] as const){const requested=plan.assets.find(x=>!x.preview&&x.placement===placement&&x.phase===a.phase)??(/^(Unspecified|Campaign)$/.test(a.phase)?plan.assets.find(x=>!x.preview&&x.placement===placement&&x.phase==='Launch'):undefined);if(requested)await replace(role,(p,old)=>finishedCompact(p,pack,plan,{...requested,width:old.width,height:Math.max(old.height,placement==='GT'?64:90)}));}
 n.name='Homepage / '+a.viewport+' / '+a.phase+' / reference context';return n;
}
export async function finishedSupport(parent:FrameNode,plan:Plan,m:Module,w:number){
 const n=stack(parent,'Hero / support and CTA',w,w<600?16:32,w<600?24:64);n.fills=[paint(C.white)];n.counterAxisAlignItems='CENTER';
 if(m.support)label(n,'Support',m.support,w-n.paddingLeft*2,w<600?17:32,'Regular',C.ink,'CENTER');
 await cta(n,m.cta||plan.fields.cta,w-n.paddingLeft*2,w<600);return n;
}
