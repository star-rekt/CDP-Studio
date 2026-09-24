import {renderBoard,boardIndex} from './board';
import {VERSION} from '../shared/version';
import type {Part} from '../library/parts';
import {resolveMaster,loadFonts} from '../library/render';
import {resolveImagePaint} from '../library/images';
import {planCampaign,assertBuildable,type Draft,type Plan,type Asset,type Module} from '../campaign/planner';
import {diagnosticChunks} from '../campaign/diagnostics';
import type {Report} from '../shared/messages';
import gallery from '../config/gallery.json';
import {assetKey} from '../campaign/media';
import {heroRegions} from '../campaign/variation';
import {C,P,paint,colorVariables,imageHashes,frame,stack,label,instance,mark,texture,getHash} from './canvas';
import {photo,uploaded,logo,brandRow,cta} from './assets';
import {urgency} from './copy';
import {compact,categoryTile,badgeFrame} from './placements';
import {prepareShells,installShells,openShell,slot,referenceProduct,productCard,productDetails,productText,productPrice,replaceCardImage,topBanner,phoneChrome,type ShellLibrary} from './shells';
import {campaignSurface} from '../campaign/variation';
function collectRecipes(plan:Plan){const out:Part[]=[P('Brand/Logo',{Tone:'Ink',Size:'Small'}),P('Offer/Amount',{Size:'XL',Tone:'Ink'}),P('Promo/CTA',{Label:plan.fields.cta,Treatment:'Ink'}),P('Graphic/Arrow/arrow-01',{Color:'Cream'}),P('Graphic/Arrow/arrow-01',{Color:'Ink'})];
 for(const s of plan.styles)for(const f of [s.circle,s.line,s.backing])out.push(P(f,{Color:s.accent}));
 for(const shape of ['Rounded','Stepped'] as const)out.push(P('Image/Window',{Shape:shape,Treatment:'Plain'}));
 return out;
}
export async function preflight(draft:Draft){const plan=planCampaign(draft),errors=new Set<string>();
 assertBuildable(plan);
 for(const p of collectRecipes(plan)){try{const master=await resolveMaster(p);await loadFonts(master);if(p.family==='SC/v1/Image/Window')resolveImagePaint(master,[]);}catch(e){errors.add(p.family+': '+String(e));}}
 for(const style of ['Regular','Bold','ExtraBold'])try{await figma.loadFontAsync({family:'Quiet Sans',style});}catch{errors.add('Install/enable Quiet Sans '+style+'.');}
 if(errors.size)throw Error('Library/font check failed before creating artwork.\n'+[...errors].join('\n'));
 for(const [key,art]of Object.entries(plan.fields.artwork??{}))getHash(key+':'+art.data,art.data);
 colorVariables.clear();for(const variable of await figma.variables.getLocalVariablesAsync('COLOR')){const key=Object.entries(C).find(([name])=>variable.name==='color/'+name)?.[1];if(key)colorVariables.set(key.toUpperCase(),variable);}
 await prepareShells();
 return plan;
}
/** Related offer content is an auto-layout stack, not a scaled monolithic message. */
async function offer(parent:FrameNode,plan:Plan,phase:string,v:number,w:number,mobile:boolean,m?:Module,center=false){const s=plan.styles[v],f=plan.fields,pad=mobile?8:20,n=stack(parent,'Offer / semantic stack',w,mobile?10:18,pad),cw=w-pad*2,align=center?'CENTER':'LEFT';
 if(center)n.counterAxisAlignItems='CENTER';
 const top=label(n,'Urgency',urgency(phase),cw,mobile?15:Math.min(36,w*.056),'ExtraBold',s.accent==='Orange'?C.orange:C.green,align);
 top.textCase='UPPER';label(n,'Offer prefix','EXTRA',cw,mobile?24:Math.min(62,w*.092),'ExtraBold',C.ink,align);
 const amountH=mobile?104:Math.min(235,w*.36),amountFrame=frame(n,'Offer focal point',cw,amountH);amountFrame.fills=[];
 await instance(amountFrame,P('Offer/Amount',{Value:f.offer.slice(0,-1),Unit:'%','Show unit':true,Size:'XL',Tone:'Ink'}),cw*.08,amountH*.04,cw*.68,amountH*.87,center);
 const off=label(amountFrame,'Offer suffix','OFF',cw*.2,mobile?25:Math.min(54,w*.08),'ExtraBold');off.x=cw*.79;off.y=amountH*.54;
 if(v===2)await mark(amountFrame,s,cw*.02,2,cw*.76,amountH-4,s.circle,'emphasizes discount amount');
 label(n,'Offer qualifier',f.qualifier,cw,mobile?22:Math.min(44,w*.068),'Bold',C.ink,align);
 label(n,'Coupon','CODE '+f.code,cw,mobile?20:Math.min(40,w*.065),'ExtraBold',s.accent==='Orange'?C.orange:C.green,align);
 label(n,'Dates',f.dates,cw,mobile?14:24,'Regular',C.ink,align);
 if(m?.support||f.support)label(n,'Support copy',m?.support||f.support,cw,mobile?16:Math.min(29,w*.042),'Regular',C.ink,align);
 await cta(n,m?.cta||f.cta,cw,mobile,s.cta);return n;
}
async function hero(parent:FrameNode,plan:Plan,phase:string,v:number,w:number,minHeight:number,m?:Module){
 const mobile=w<600,s=plan.styles[v],h=m?(mobile?740:v===0?1140:1420):minHeight,n=frame(parent,'Hero / '+(m?.label??phase),w,h),regions=heroRegions(s,w,h);
 n.fills=[paint(campaignSurface(s))];texture(n,w,h);const pool=gallery.images.filter(i=>i.pursuits.includes(plan.fields.pursuit)).map(i=>i.id),ids=s.imageId?[s.imageId,...(plan.fields.varyImages===false?[]:pool.filter(id=>id!==s.imageId))]:[];
 const pad=mobile?20:56,box=ids.length?regions.message:{x:pad,y:pad,width:w-pad*2,height:h-pad*2},content=await offer(n,plan,phase,v,box.width,mobile,m,s.layout!=='split'),k=Math.min(1,box.height/content.height);if(s.layout==='poster'){content.fills=[paint(C.white)];content.cornerRadius=12;}if(k<1)content.rescale(k);content.x=box.x+(box.width-content.width)/2;content.y=box.y+(box.height-content.height)/2;
 const photos=[...regions.photos];
 // Do not repeat the same photo to fill a collage: merge the lower pair when the pursuit pool is small.
 if(photos.length===3&&ids.length<3){const [top,left,right]=photos;photos.splice(0,3,...(ids.length===1?[{...top,height:left.y+left.height-top.y}]:[top,{...left,width:right.x+right.width-left.x}]));}
 if(photos.length===2&&ids.length===1){const [left,right]=photos;photos.splice(0,2,{...left,width:right.x+right.width-left.x});}
 for(const [i,b]of photos.entries())if(ids.length)await photo(n,plan,ids[i],b.x,b.y,b.width,b.height,b.shape,s);
 return n;
}
async function grid(parent:FrameNode,plan:Plan,m:Module,v:number,w:number,library:ShellLibrary){const mobile=w<600,pad=mobile?20:Math.round(w*plan.styles[v].inset),gap=mobile?16:plan.styles[v].gap,n=stack(parent,m.label,w,gap,pad),inner=w-pad*2;
 n.fills=[paint(C.white)];label(n,'Module headline',m.heading,inner,mobile?24:48,'ExtraBold',C.ink,'CENTER');
 const emphasis=frame(n,'Graphic / groups this module',inner,mobile?8:16);emphasis.fills=[];await mark(emphasis,plan.styles[v],inner*.2,0,inner*.6,emphasis.height,plan.styles[v].line,'emphasizes module headline');
 const items=m.items.length?m.items:['1','2','3','4'];
 if(m.kind==='categories'){
  const hasCutouts=m.cutouts&&items.every(name=>plan.fields.artwork?.[assetKey('category',name)]);
  if(!hasCutouts){for(const name of items)await categoryTile(n,plan,name,v,inner,mobile?140:310,true);}
  else{const cols=mobile?2:plan.styles[v].columns,cw=(inner-gap*(cols-1))/cols;for(let i=0;i<items.length;i+=cols){const row=frame(n,'Category row',inner,cw+70);row.fills=[];for(let j=0;j<cols&&i+j<items.length;j++){const name=items[i+j],a=plan.fields.artwork![assetKey('category',name)],x=j*(cw+gap);uploaded(row,assetKey('category',name),a,x,0,cw,cw);const t=label(row,'Category label',name,cw,mobile?16:32,'Bold',C.ink,'CENTER');t.x=x;t.y=cw+12;}}}
 }else if(m.kind==='brands'){
  const cw=(inner-gap)/2,h=mobile?120:300;for(let i=0;i<items.length;i+=2){const row=frame(n,'Brand row',inner,h);row.fills=[];for(let j=0;j<2&&i+j<items.length;j++){const cell=frame(row,'Brand / '+items[i+j],cw,h);cell.x=j*(cw+gap);cell.fills=[paint('#E9DFD1')];await logo(cell,plan,items[i+j],cw*.1,h*.25,cw*.8,h*.5);}}
 }else if(m.kind==='products'){
  const cw=(inner-gap)/2,h=cw+(mobile?102:210);for(let i=0;i<4;i+=2){const row=frame(n,'Product recommendation row',inner,h);row.fills=[];for(let j=0;j<2;j++){const key='product:'+(i+j+1),a=plan.fields.artwork?.[key],cell=frame(row,'Product recommendation / '+(i+j+1)+(a?'':' / feed input required'),cw,h);cell.x=j*(cw+gap);cell.fills=[];
   if(a)uploaded(cell,key,a,0,0,cw,cw);else referenceProduct(library,cell,i+j,cw,cw);
   const copy=stack(cell,'Product copy',cw,mobile?4:10);copy.y=cw+12;label(copy,'Brand',a?.brand||'FPO · Sample brand',cw,mobile?12:24,'Bold');label(copy,'Product name',a?.productName||'Sample product — replace with feed',cw,mobile?14:27);if(a?.price)label(copy,'Price',a.price,cw,mobile?14:27,'Bold');label(copy,'Product CTA','Shop Now',cw,mobile?13:25,'Bold');cell.resize(cw,cw+12+copy.height);row.resize(inner,Math.max(...row.children.map(c=>c.height)));}}
 }else label(n,'Unmapped module',m.heading,inner,mobile?18:30);
 await cta(n,m.cta||'Shop All',inner,mobile);n.counterAxisAlignItems='CENTER';return n;
}
async function phonePreview(parent:FrameNode,plan:Plan,a:Asset,v:number,library:ShellLibrary){
 const kind=a.preview!,content=openShell(library,parent,kind,375);
 const gt=plan.assets.find(x=>x.placement==='GT'&&x.viewport==='Mobile'&&x.phase===a.phase)??plan.assets.find(x=>x.placement==='GT'&&x.viewport==='Mobile');
 if(gt)await compact(slot(content,'campaign.gt'),plan,gt,v);
 const categories=[...new Map(plan.assets.filter(x=>x.category&&x.viewport==='Mobile').map(x=>[x.category,x])).values()];
 let focus:FrameNode|undefined;
 if(kind==='Home'||kind==='CPLP'){
  await hero(slot(content,'campaign.hero'),plan,a.phase,v,375,680);
  const cb=plan.assets.find(x=>x.placement==='CB'&&x.viewport==='Mobile'&&x.phase===a.phase)??plan.assets.find(x=>x.placement==='CB'&&x.viewport==='Mobile');
  if(cb)await compact(slot(content,'campaign.cb'),plan,cb,v);
  if(kind==='CPLP'){const nav=slot(content,'category.navigation');nav.paddingLeft=nav.paddingRight=20;nav.paddingTop=nav.paddingBottom=20;nav.itemSpacing=16;label(nav,'Landing page title','Shop '+plan.fields.qualifier,335,24,'ExtraBold');label(nav,'Category navigation',categories.map(c=>c.category).join(' · '),335,15);}
  for(const c of (kind==='Home'?categories.slice(0,4):categories))await categoryTile(slot(content,'campaign.categories'),plan,c.category!,v,375,160,kind==='Home');
 }
 if(kind==='PLP'){
  const heading=slot(content,'listing.heading');heading.paddingLeft=heading.paddingRight=20;heading.paddingTop=heading.paddingBottom=20;
  label(heading,'Listing title','Shop '+plan.fields.qualifier,335,24,'ExtraBold');
 }
 if(kind==='Home'||kind==='CPLP'||kind==='PLP'){
  const merch=slot(content,'merchandise');merch.paddingLeft=merch.paddingRight=20;merch.paddingTop=merch.paddingBottom=20;merch.itemSpacing=20;
  for(let i=0;i<4;i+=2){const row=frame(merch,'Merchandise / product row',335,1,true);row.fills=[];row.layoutMode='HORIZONTAL';row.primaryAxisSizingMode='FIXED';row.counterAxisSizingMode='AUTO';row.itemSpacing=15;row.counterAxisAlignItems='MIN';
   for(let j=0;j<2;j++){
    const index=i+j,key='product:'+(index+1),art=plan.fields.artwork?.[key],card=productCard(library,row),image=replaceCardImage(card);
    if(art)uploaded(image,key,art,0,0,image.width,image.height);else referenceProduct(library,image,index,image.width,image.height);
    productText(card,'brand',art?.brand||'FPO · Sample brand');productText(card,'name',art?.productName||'Sample product');productPrice(card,art?.price);
    const badge=slot(card,'campaign.badge');await badgeFrame(badge,plan,badge.width,64,v);if(!focus)focus=badge;
   }
  }
 }else{
  const merch=slot(content,'merchandise');merch.paddingLeft=merch.paddingRight=20;merch.paddingTop=merch.paddingBottom=12;
  const art=plan.fields.artwork?.['product:1'];const image=frame(merch,'Merchandise / product thumbnail',335,120);image.fills=[];
  if(art)uploaded(image,'product:1',art,0,0,335,120);else referenceProduct(library,image,0,335,120);
  const target=slot(content,'product.details');target.paddingLeft=target.paddingRight=20;target.paddingTop=target.paddingBottom=20;
  const details=productDetails(library,target);productText(details,'brand',art?.brand||'FPO · Sample brand');productText(details,'name',art?.productName||'Sample product — preview only');productPrice(details,art?.price);
  const badge=slot(details,'campaign.badge');await badgeFrame(badge,plan,badge.width,64,v);focus=badge;
 }
 const focusY=(kind==='PDP'||kind==='PLP')&&focus?Math.max(0,focus.absoluteTransform[1][2]-content.absoluteTransform[1][2]-360):0;
 const phone=phoneChrome(library,parent,content,focusY);phone.name='Mobile screen / '+kind+' / '+a.phase+' / scrollable context';
 label(parent,'Context note','375px screen · scrollable preview. Merchandise, prices and controls are FPO; replace/approve before use.',411,12);
 return phone;
}
export async function buildCampaign(draft:Draft,onProgress:(message:string)=>void=()=>{}):Promise<Report>{
 onProgress('Checking components, image slots and fonts…');imageHashes.clear();const plan=await preflight(draft);onProgress('Preparing reusable SAC shells…');const library=await installShells(await prepareShells()),page=figma.createPage();page.name='SAC Campaign / '+plan.fields.name+' / seed '+plan.styleSeed;await figma.setCurrentPageAsync(page);
 const report:Report={pageId:page.id,created:[],warnings:[...plan.issues],unresolved:[...new Set([...plan.assets.flatMap(a=>a.unresolved),...plan.handoff.filter(h=>h.unresolved).map(h=>h.label),...plan.inputs])],status:'built-needs-review'};
 try{const chunks=diagnosticChunks(plan);page.setSharedPluginData('sacCampaign','source_index',JSON.stringify({version:VERSION,fingerprint:plan.sourceFingerprint,chunks:chunks.length}));for(let i=0;i<chunks.length;i++)page.setSharedPluginData('sacCampaign','source_'+i,chunks[i]);
 const board=await renderBoard(page,plan,async(section,a,v)=>{
  onProgress(`${plan.alternatives[v]} · ${a.channel} · ${a.placement} · ${a.viewport??''}`);
  const wrapper=frame(section,[plan.fields.name,plan.alternatives[v],a.preview?'Mobile screen / '+a.preview:a.channel,a.placement,a.category,a.phase,a.viewport,`${a.width}px`].filter(Boolean).join(' / '),a.width,1,true);
  if(a.preview)await phonePreview(wrapper,plan,a,v,library);
  else if(a.channel==='Email'){const shell=openShell(library,wrapper,'Email',a.width),firstHero=a.modules.find(m=>m.kind==='hero');topBanner(library,slot(shell,'campaign.top-banner'),a.width,firstHero?.banner||urgency(a.phase));for(const m of a.modules){if(m.kind==='hero'){const target=slot(shell,'campaign.hero');await hero(target,plan,a.phase,v,a.width,a.width<600?600:1100,m);await brandRow(target,plan,m.brands,a.width);}else await grid(slot(shell,'campaign.modules'),plan,m,v,a.width,library);}}
  else if(a.category)await categoryTile(wrapper,plan,a.category,v,a.width,a.height);
  else if(/Badging/.test(a.placement))await badgeFrame(wrapper,plan,a.width,a.height,v);
  else if(a.placement==='GT'||a.placement==='CB')await compact(wrapper,plan,a,v);
  else await hero(wrapper,plan,a.phase,v,a.width,a.height);
  if(!a.preview)wrapper.exportSettings=[{format:'PNG',constraint:{type:'SCALE',value:1}}];
  wrapper.setPluginData('sac-style',JSON.stringify({seed:plan.styleSeed,...plan.styles[v]}));wrapper.setPluginData('sac-requirements',JSON.stringify(a.requirementIds));wrapper.setPluginData('sac-unresolved',JSON.stringify(a.unresolved));
  for(const t of a.preview?[]:wrapper.findAllWithCriteria({types:['TEXT']})){let p:BaseNode|null=t,visible=true;while(p&&p!==wrapper){if('visible'in p&&!p.visible){visible=false;break;}p=p.parent;}if(!visible)continue;const b=t.absoluteBoundingBox,r=wrapper.absoluteBoundingBox;if(b&&r&&(b.x<r.x-1||b.y<r.y-1||b.x+b.width>r.x+r.width+1||b.y+b.height>r.y+r.height+1))report.warnings.push('Text outside asset: '+wrapper.name+' / '+t.name);}
  report.created.push({nodeId:wrapper.id,name:wrapper.name});return wrapper;
 });
 report.sections=board.destinations;
 const handoffSection=figma.createSection();page.appendChild(handoffSection);handoffSection.name='08 · Checklist and copy handoff';handoffSection.x=0;handoffSection.y=board.nextY;
 const handoff=frame(handoffSection,'Campaign checklist + copy handoff',1400,1,true);handoff.x=40;handoff.y=40;handoff.paddingTop=handoff.paddingBottom=handoff.paddingLeft=handoff.paddingRight=40;handoff.itemSpacing=24;
 label(handoff,'Status',`${plan.fields.name}\nBuilder ${VERSION} · Source ${plan.sourceFingerprint}\nSeed ${plan.styleSeed} · Three alternatives.\n${plan.assets.filter(a=>!a.preview).length*3} export frames + ${plan.assets.filter(a=>a.preview).length*3} context previews.\nOriginal brief and output manifest retained in page metadata.\nTemplate support copy and footer links remain editable. Reference merchandise is FPO, not a supplied campaign SKU. Review merchandise and destination links before export.`,1320,25);
 label(handoff,'Unresolved inputs',[...new Set([...report.unresolved,...report.warnings])].join('\n')||'No detected missing inputs. Visual review still required.',1320,22);
 for(const h of plan.handoff)label(handoff,h.label,h.label+'\n'+h.text,1320,22);
 const coverage=plan.requirements.map(r=>{const a=plan.assets.find(a=>a.requirementIds.includes(r.id));return `${a?(a.unresolved.length?'DRAFT / INPUT REQUIRED':'REPRESENTED'):plan.handoff.some(h=>h.id===r.id)?'HANDOFF':'UNBUILT'} · ${r.channel} · ${r.phase} · ${r.placement}`;});label(handoff,'Requirement coverage',coverage.join('\n'),1320,22);report.created.push({nodeId:handoff.id,name:handoff.name});
 handoffSection.resizeWithoutConstraints(1480,handoff.height+80);report.sections.push({nodeId:handoffSection.id,name:handoffSection.name});
 const index=boardIndex(page,plan,report.sections);report.created.push({nodeId:index.id,name:index.name});
 page.setPluginData('sac-builder',JSON.stringify({version:VERSION,status:'built-needs-review',sourceRequirements:plan.requirements.length}));figma.currentPage.selection=[];figma.viewport.scrollAndZoomIntoView([index]);return report;
 }catch(e){report.status='partial';report.warnings.push('Build interrupted: '+String(e));page.name+=' / INCOMPLETE';return report;}
}
