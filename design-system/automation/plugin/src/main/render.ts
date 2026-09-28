import {categoryRows} from '../campaign/exploration';
import {errorMessage} from '../shared/errors';
import {renderBoard,boardIndex} from './board';
import {VERSION} from '../shared/version';
import type {Part} from '../library/parts';
import {resolveMaster,loadFonts} from '../library/render';
import {planCampaign,assertBuildable,type Draft,type Plan,type Asset,type Module} from '../campaign/planner';
import {diagnosticChunks} from '../campaign/diagnostics';
import type {Report} from '../shared/messages';
import {findings,unmetRequests} from '../campaign/principles';
import {C,P,paint,colorVariables,imageHashes,frame,stack,label,getHash,tone} from './canvas';
import {uploaded,brandRow,cta} from './assets';
import {urgency} from './copy';
import {badgeFrame} from './placements';
import {prepareShells,installShells,openShell,slot,referenceProduct,productCard,productDetails,productText,productPrice,replaceCardImage,topBanner,phoneChrome,type ShellLibrary} from './shells';
import {prepareFinishedPack,installFinishedPack,type FinishedPack} from '../library/finished';
import {finishedHero,finishedCategory,explorationCategory,finishedBrands,finishedModuleHeader,finishedCompact,finishedHome,finishedSupport} from './finished-render';
function collectRecipes(plan:Plan):Part[]{return [P('Promo/CTA',{Label:plan.fields.cta,Treatment:'Ink'}),P('Promo/CTA',{Label:plan.fields.cta,Treatment:'Orange'}),P('Promo/CTA',{Label:plan.fields.cta,Treatment:'Cream'}),P('Promo/Message',{Align:'Left',Tone:'Ink'}),P('Promo/Message',{Align:'Left',Tone:'Cream'}),P('Offer/Lockup',{Layout:'Stacked',Tone:'Ink','Show emphasis':true}),P('Offer/Lockup',{Layout:'Stacked',Tone:'Cream','Show emphasis':true}),P('Promo/Urgency',{Label:'x',Treatment:'PlainInk'}),P('Promo/Urgency',{Label:'x',Treatment:'PlainCream'}),P('Promo/Coupon',{Prefix:'CODE','Show prefix':true,Code:'x',Layout:'Inline',Tone:'Ink'}),P('Offer/Copy',{Text:'x',Role:'Qualifier',Tone:'Ink'}),P('Offer/Copy',{Text:'x',Role:'Date',Tone:'Ink'}),P('Offer/Amount',{Size:'XL',Tone:'Ink'}),P('Offer/Amount',{Size:'XL',Tone:'Cream'}),P('Brand/Logo',{Tone:'Ink',Size:'Small'}),P('Image/Window',{Shape:'Stepped',Treatment:'Plain'}),...plan.exploration.flatMap(s=>[P(s.paper),P('Graphic/Paper/torn-paper-wide'),P(s.line),P(s.circle)])];}
export async function preflight(draft:Draft){const plan=planCampaign(draft),errors=new Set<string>();
 assertBuildable(plan);
 if(plan.fields.referenceImagery===false&&!plan.fields.imageId)throw Error("Choose a pursuit photo or enable finished-reference photography before building.");
 for(const p of collectRecipes(plan)){try{const master=await resolveMaster(p);await loadFonts(master);if(/Graphic\/Paper\//.test(p.family)&&master.findAllWithCriteria({types:['VECTOR']}).length!==1)throw Error('Expected one editable vector path carrier.');}catch(e){errors.add(p.family+': '+String(e));}}
 for(const style of ['Regular','Bold','ExtraBold'])try{await figma.loadFontAsync({family:'Quiet Sans',style});}catch{errors.add('Install/enable Quiet Sans '+style+'.');}
 if(errors.size)throw Error('Library/font check failed before creating artwork.\n'+[...errors].join('\n'));
 for(const [key,art]of Object.entries(plan.fields.artwork??{}))getHash(key+':'+art.data,art.data);
 colorVariables.clear();for(const variable of await figma.variables.getLocalVariablesAsync('COLOR')){const key=Object.entries(C).find(([name])=>variable.name==='color/'+name)?.[1];if(key)colorVariables.set(key.toUpperCase(),variable);}
 tone.collection=null;tone.modes.clear();
 for(const c of await figma.variables.getLocalVariableCollectionsAsync())if(c.name==='SAC v1 · Tone'){tone.collection=c;for(const m of c.modes)tone.modes.set(m.name,m.modeId);}
 await prepareShells();const finished=await prepareFinishedPack();plan.issues.push(...finished.warnings);
 return plan;
}
async function grid(parent:FrameNode,plan:Plan,m:Module,v:number,w:number,library:ShellLibrary,pack:FinishedPack){const mobile=w<600,pad=mobile?20:Math.round(w*plan.styles[v].inset),gap=mobile?16:plan.styles[v].gap,n=stack(parent,m.label,w,gap,pad),inner=w-pad*2;
 n.fills=[paint(C.white)];finishedModuleHeader(n,pack,m.heading,inner);
 const items=m.items.length?m.items:['1','2','3','4'];
 if(m.kind==='categories'){
  if(plan.exploration[v].category==='reference'){for(const name of items)await finishedCategory(n,pack,plan,name,v,inner);}
  else {let index=0;for(const count of categoryRows(plan.exploration[v],items.length,w)){
   const row=stack(n,'Category row / '+plan.exploration[v].category,inner,gap);row.layoutMode='HORIZONTAL';row.counterAxisSizingMode='AUTO';row.primaryAxisSizingMode='FIXED';
   const cw=(inner-gap*(count-1))/count;for(let j=0;j<count;j++)await explorationCategory(row,pack,plan,items[index++],v,cw,undefined,count===1);
  }}
 }else if(m.kind==='brands'){
  await finishedBrands(n,pack,plan,m,v,inner);
 }else if(m.kind==='products'){
  const cw=(inner-gap)/2,h=cw+(mobile?102:210);for(let i=0;i<4;i+=2){const row=frame(n,'Product recommendation row',inner,h);row.fills=[];for(let j=0;j<2;j++){const key='product:'+(i+j+1),a=plan.fields.artwork?.[key],cell=frame(row,'Product recommendation / '+(i+j+1)+(a?'':' / feed input required'),cw,h);cell.x=j*(cw+gap);cell.fills=[];
   if(a)uploaded(cell,key,a,0,0,cw,cw);else referenceProduct(library,cell,i+j,cw,cw);
   const copy=stack(cell,'Product copy',cw,mobile?4:10);copy.y=cw+12;label(copy,'Brand',a?.brand||'FPO · Sample brand',cw,mobile?12:24,'Bold');label(copy,'Product name',a?.productName||'Sample product — replace with feed',cw,mobile?14:27);if(a?.price)label(copy,'Price',a.price,cw,mobile?14:27,'Bold');label(copy,'Product CTA','Shop Now',cw,mobile?13:25,'Bold');cell.resize(cw,cw+12+copy.height);row.resize(inner,Math.max(...row.children.map(c=>c.height)));}}
 }else label(n,'Unmapped module',m.heading,inner,mobile?18:30);
 await cta(n,m.cta||'Shop All',inner,mobile);n.counterAxisAlignItems='CENTER';return n;
}
async function phonePreview(parent:FrameNode,plan:Plan,a:Asset,v:number,library:ShellLibrary,pack:FinishedPack){
 if(a.preview==='Home'){const home=await finishedHome(parent,pack,plan,a,v);if(a.viewport==='Mobile')phoneChrome(library,parent,home);label(parent,'Context note','Reference storefront context; non-campaign merchandise and other offers are FPO.',a.width,12);return home;}
 const kind=a.preview!,content=openShell(library,parent,kind,375);
 const gt=plan.assets.find(x=>x.placement==='GT'&&x.viewport==='Mobile'&&x.phase===a.phase)??plan.assets.find(x=>x.placement==='GT'&&x.viewport==='Mobile');
 if(gt)finishedCompact(slot(content,'campaign.gt'),pack,plan,gt,v);
 const categories=[...new Map(plan.assets.filter(x=>x.category&&x.viewport==='Mobile').map(x=>[x.category,x])).values()];
 let focus:FrameNode|undefined;
 if(kind==='CPLP'){
  await finishedHero(slot(content,'campaign.hero'),pack,plan,a.phase,v,375,v===2?640:440);
  const cb=plan.assets.find(x=>x.placement==='CB'&&x.viewport==='Mobile'&&x.phase===a.phase)??plan.assets.find(x=>x.placement==='CB'&&x.viewport==='Mobile');
  if(cb)finishedCompact(slot(content,'campaign.cb'),pack,plan,cb,v);
  if(kind==='CPLP'){const nav=slot(content,'category.navigation');nav.paddingLeft=nav.paddingRight=20;nav.paddingTop=nav.paddingBottom=20;nav.itemSpacing=16;label(nav,'Landing page title','Shop '+plan.fields.qualifier,335,24,'ExtraBold');label(nav,'Category navigation',categories.map(c=>c.category).join(' · '),335,15);}
  for(const c of categories)await explorationCategory(slot(content,'campaign.categories'),pack,plan,c.category!,v,375,160);
 }
 if(kind==='PLP'){
  const heading=slot(content,'listing.heading');heading.paddingLeft=heading.paddingRight=20;heading.paddingTop=heading.paddingBottom=20;
  label(heading,'Listing title','Shop '+plan.fields.qualifier,335,24,'ExtraBold');
 }
 if(kind==='CPLP'||kind==='PLP'){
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
export async function buildCampaign(draft:Draft,onProgress:(message:string)=>void=()=>{
 findings.length=0;unmetRequests.length=0;}):Promise<Report>{
 onProgress('Checking components, image slots and fonts…');imageHashes.clear();const plan=await preflight(draft);onProgress('Preparing reusable SAC shells…');const preparedShells=await prepareShells(),preparedFinished=await prepareFinishedPack();const library=await installShells(preparedShells),pack=await installFinishedPack(preparedFinished),page=figma.createPage();page.name='SAC Campaign / '+plan.fields.name+' / seed '+plan.styleSeed;await figma.setCurrentPageAsync(page);
 const report:Report={pageId:page.id,created:[],warnings:[...plan.issues],unresolved:[...new Set([...plan.assets.flatMap(a=>a.unresolved),...plan.handoff.filter(h=>h.unresolved).map(h=>h.label),...plan.inputs])],status:'built-needs-review'};
 let activeWrapper:FrameNode|null=null;
 try{const chunks=diagnosticChunks(plan);page.setSharedPluginData('sacCampaign','source_index',JSON.stringify({version:VERSION,fingerprint:plan.sourceFingerprint,chunks:chunks.length}));for(let i=0;i<chunks.length;i++)page.setSharedPluginData('sacCampaign','source_'+i,chunks[i]);
 const board=await renderBoard(page,plan,async(section,a,v)=>{
  onProgress(`${plan.alternatives[v]} · ${a.channel} · ${a.placement} · ${a.viewport??''}`);
  const wrapper=frame(section,[plan.fields.name,plan.alternatives[v],a.preview?(a.viewport==='Desktop'?'Desktop screen / ':'Mobile screen / ')+a.preview:a.channel,a.placement,a.category,a.phase,a.viewport,`${a.width}px`].filter(Boolean).join(' / '),a.width,1,true);
  activeWrapper=wrapper;
  if(a.preview)await phonePreview(wrapper,plan,a,v,library,pack);
  else if(a.channel==='Email'){const shell=openShell(library,wrapper,'Email',a.width),firstHero=a.modules.find(m=>m.kind==='hero');topBanner(library,slot(shell,'campaign.top-banner'),a.width,firstHero?.banner||urgency(a.phase));for(const m of a.modules){if(m.kind==='hero'){const target=slot(shell,'campaign.hero');await finishedHero(target,pack,plan,a.phase,v,a.width,a.width<600?(v===2?680:v===1?520:440):(v===2?1200:960));await finishedSupport(target,plan,m,a.width);await brandRow(target,plan,m.brands,a.width);}else await grid(slot(shell,'campaign.modules'),plan,m,v,a.width,library,pack);}}
  else if(a.category)await explorationCategory(wrapper,pack,plan,a.category,v,a.width,a.height);
  else if(/Badging/.test(a.placement))await badgeFrame(wrapper,plan,a.width,a.height,v);
  else if(a.placement==='GT'||a.placement==='CB')finishedCompact(wrapper,pack,plan,a,v);
  else await finishedHero(wrapper,pack,plan,a.phase,v,a.width,a.height,a.channel==='Paid Social');
  if(!a.preview)wrapper.exportSettings=[{format:'PNG',constraint:{type:'SCALE',value:1}}];
  wrapper.setSharedPluginData('sacCampaign','exploration',JSON.stringify(plan.exploration[v]));
  wrapper.setPluginData('sac-style',JSON.stringify({seed:plan.styleSeed,...plan.styles[v]}));wrapper.setPluginData('sac-requirements',JSON.stringify(a.requirementIds));wrapper.setPluginData('sac-unresolved',JSON.stringify(a.unresolved));
  for(const t of a.preview?[]:wrapper.findAllWithCriteria({types:['TEXT']})){let p:BaseNode|null=t,visible=true;while(p&&p!==wrapper){if('visible'in p&&!p.visible){visible=false;break;}p=p.parent;}if(!visible)continue;const b=t.absoluteBoundingBox,r=wrapper.absoluteBoundingBox;if(b&&r&&(b.x<r.x-1||b.y<r.y-1||b.x+b.width>r.x+r.width+1||b.y+b.height>r.y+r.height+1))report.warnings.push('Text outside asset: '+wrapper.name+' / '+t.name);}
  report.created.push({nodeId:wrapper.id,name:wrapper.name});activeWrapper=null;return wrapper;
 });
 for(const u of unmetRequests)for(const r of u.requests)report.warnings.push(`Guide request unmet \u00b7 ${u.asset} \u00b7 ${r}`);
 for(const f of findings)for(const v of f.violations)report.warnings.push(`${v.severity==='hard'?'BLOCKS':'Review'} \u00b7 ${v.rule} \u00b7 ${f.asset} \u00b7 ${v.mark}: ${v.message}`);
 report.warnings.push(...pack.warnings.filter(w=>!report.warnings.includes(w)));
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
 }catch(e){report.status='partial';if(activeWrapper){const retained=activeWrapper as FrameNode;report.incomplete=[{nodeId:retained.id,name:retained.name}];report.warnings.push('Interrupted output: '+retained.name);}report.warnings.push('Build interrupted: '+errorMessage(e));page.name+=' / INCOMPLETE';report.sections=page.children.filter(n=>n.type==='SECTION').map(n=>({nodeId:n.id,name:n.name}));return report;}finally{report.warnings.push(...pack.warnings.filter(w=>!report.warnings.includes(w)));}
}
