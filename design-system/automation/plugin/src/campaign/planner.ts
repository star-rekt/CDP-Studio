import {campaignSupport} from './support';
import {extractBrief} from './brief';
import type {Requirement} from './types';
import gallery from '../config/gallery.json';
import {assetKey,brandKey,validateArtwork,type Artwork} from './media';
import {styleSet,hashSeed,type StyleSpec} from './variation';
import {EXPLORATION_NAMES,explorationSet,type Exploration} from './exploration';

export const PURSUITS=['hike','camp','ski','travel','lifestyle','climb','bike','snowboard','trail-run'] as const;
export type Pursuit=typeof PURSUITS[number];
export type CampaignFields={name:string;offer:string;code:string;dates:string;qualifier:string;support:string;cta:string;pursuit:Pursuit;imageId:string;copy:Record<string,string>;socialFormats:string[];styleSeed?:string;varyImages?:boolean;referenceImagery?:boolean;artwork?:Record<string,Artwork>;focalPoints?:Record<string,{x:number;y:number}>;categoryTreatment?:'Auto'|'Photo bands'|'Cutout grid'};
export type Draft={briefText:string;fields:CampaignFields};
export type Module={id:string;label:string;kind:'hero'|'categories'|'brands'|'products'|'unsupported';phase:string;banner:string;cta:string;support:string;heading:string;items:string[];brands:string[];cutouts:boolean;requirementIds:string[];unresolved:string[]};
export type Asset={id:string;channel:string;placement:string;phase:string;width:number;height:number;viewport?:'Desktop'|'Mobile';category?:string;preview?:'Home'|'PDP'|'PLP'|'CPLP';modules:Module[];requirementIds:string[];unresolved:string[]};
export type Plan={fields:CampaignFields;briefText:string;sourceFingerprint:string;assets:Asset[];handoff:{id:string;label:string;text:string;unresolved:boolean}[];requirements:Requirement[];issues:string[];blockingIssues:string[];inputs:string[];alternatives:string[];styles:StyleSpec[];exploration:Exploration[];styleSeed:string};
const children=(rs:Requirement[],id:string)=>rs.filter(r=>r.parentId===id);
export function matchingImages(pursuit:Pursuit){return gallery.images.filter(i=>(i.pursuits as string[]).includes(pursuit));}
export function readDraft(briefText:string):Draft{
 const map=extractBrief(briefText);
 // Clipboard text may contain plain, bold or inline labels. Preserve the original
 // brief for coverage/evidence; normalize only the field-extraction view.
 const lines=briefText.replace(/\r\n?/g,'\n').split('\n').map(line=>line
  .replace(/&(?:#x20|#32|nbsp|#160);/gi,' ').replace(/[\u200B-\u200D\uFEFF]/g,'')
  .replace(/\*\*/g,'').replace(/^\s*#{1,6}\s+/,'').replace(/^\s*[-*·]\s+/,'').trim());
 const label=/^(Sale Name|Sale Type|Offer|Code|Coupon Code|Dates|Categories|Brands|CTA|Site Assets|HP Hero|GT|CB|Email|Category)\s*:?(?:\s*)$/i;
 const section=(name:string)=>{
  const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const inline=new RegExp('^'+escaped+'\\s*:\\s*(.+)$','i');
  for(let i=0;i<lines.length;i++){
   const sameLine=lines[i].match(inline);if(sameLine)return sameLine[1].trim();
   if(lines[i].replace(/:\s*$/,'').toLowerCase()!==name.toLowerCase())continue;
   const next=lines.slice(i+1).find(line=>line.length>0);
   if(next&&!label.test(next))return next;
  }
  return '';
 };
 const supported=campaignSupport(briefText).supported;
 const offer=supported?(section('Offer').match(/\d+(?:\.\d+)?%/)?.[0]??briefText.match(/extra\s+(\d+(?:\.\d+)?%)/i)?.[1]??''):section('Offer');
 const categories=section('Categories');
 const pursuit:Pursuit=/fall|autumn/i.test(briefText)?'hike':/ski|snow/i.test(categories)?'ski':/camp/i.test(categories)?'camp':'hike';
 const code=section('Code')||section('Coupon Code')||briefText.match(/(?:use|using|with)\s+(?:coupon\s+)?code\s*[:—–-]?\s*([A-Z0-9][A-Z0-9_-]*\d[A-Z0-9_-]*)\b/i)?.[1]||briefText.match(/coupon required\s*[—–:-]\s*([A-Z0-9][A-Z0-9_-]*\d[A-Z0-9_-]*)\b/i)?.[1]||'';
 const heroCTA=map.requirements.find(r=>r.placement==='CTA'&&map.requirements.some(p=>p.id===r.parentId&&p.placement==='Hero'));
 const cta=heroCTA?.expectedText||section('CTA')||(offer?`Shop Extra ${offer} Off`:'Shop the sale');
 const copy=Object.fromEntries(map.requirements.filter(r=>r.expectedText).map(r=>[r.id,r.expectedText!]));
 return {briefText,fields:{name:section('Sale Name')||(code?code+' Bump':'Bump campaign'),offer,code,dates:section('Dates'),qualifier:briefText.match(/extra\s+\d+(?:\.\d+)?%\s+off\s+(select[^\n,.—“”(]+?)(?=\s+using|\s+with|[\n,.—“”(]|$)/i)?.[1]?.trim()||'Select styles',support:/fall|autumn/i.test(briefText)?'Cooler days. More reasons to get outside. Gear up for the season.':'More adventure starts here. Find your next favorite gear.',cta,pursuit,imageId:matchingImages(pursuit)[0]?.id??'',copy,socialFormats:map.requirements.some(r=>r.channel==='Paid Social')?['Square','Portrait','Story']:[],artwork:{},categoryTreatment:'Auto',styleSeed:String(hashSeed([section('Sale Name'),offer,code,section('Dates'),categories].join('|'))),varyImages:true,referenceImagery:true}};
}
export function planCampaign(draft:Draft):Plan{
 const {fields:f,briefText}=draft;
 const support=campaignSupport(briefText);if(!support.supported)throw Error(support.message);
 if(!f)throw Error('Campaign fields are missing. Read the brief first.');
 const missing=[!f.name?.trim()?'campaign name':'',!f.offer?.trim()?'percentage offer':'',!f.code?.trim()?'coupon code':'',!f.dates?.trim()?'date copy':''].filter(Boolean);
 if(missing.length)throw Error('Missing Bump campaign fields: '+missing.join(', ')+'.');
 if(!/^\d+(?:\.\d+)?%$/.test(f.offer))throw Error('Bump offer must be a percentage such as 20%. Spend & Save and dollar-off offers need a different campaign renderer.');
 if(Number(f.offer.slice(0,-1))<=0||Number(f.offer.slice(0,-1))>=100)throw Error('Use an offer above 0% and below 100%.');
 if(!PURSUITS.includes(f.pursuit)||!Array.isArray(f.socialFormats)||f.socialFormats.some(v=>!['Square','Portrait','Story'].includes(v)))throw Error('Choose supported pursuit and social formats.');
 for(const [key,value] of Object.entries(f)){if(typeof value==='string'&&value.length>500)throw Error('Campaign field too long: '+key);}
 if(!f.copy||typeof f.copy!=='object'||Object.values(f.copy).some(v=>typeof v!=='string'||v.length>2000))throw Error('Invalid copy fields.');
 if(f.imageId&&!matchingImages(f.pursuit).some(i=>i.id===f.imageId))throw Error('Choose a photo matching the selected pursuit, or no photo.');
 if(f.styleSeed!==undefined&&(typeof f.styleSeed!=='string'||f.styleSeed.length>80))throw Error('Use a style seed of up to 80 characters.');
 if(f.referenceImagery!==undefined&&typeof f.referenceImagery!=='boolean')throw Error('Invalid reference imagery option.');
 if(f.varyImages!==undefined&&typeof f.varyImages!=='boolean')throw Error('Invalid image variation option.');
 validateArtwork(f.artwork);
 if(f.categoryTreatment&&!['Auto','Photo bands','Cutout grid'].includes(f.categoryTreatment))throw Error('Choose a supported category treatment.');
 for(const point of Object.values(f.focalPoints??{}))if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>1||point.y<0||point.y>1)throw Error('Focal points must be between 0 and 1.');
 const parsed=extractBrief(briefText),rs=parsed.requirements,assets:Asset[]=[],handoff:Plan['handoff']=[],issues=parsed.issues.map(i=>i.message);
 const campaignBrands=[...new Set(rs.filter(r=>r.kind==='visual'&&rs.some(p=>p.id===r.parentId&&/brand tiles/i.test(p.placement))).map(r=>r.placement))];
 const categoryLinks=rs.filter(r=>r.placement.startsWith('CPLP text link:'));
 const text=(r:Requirement|undefined,fallback='')=>r?(f.copy[r.id]??r.expectedText??fallback):fallback;
 function descendants(id:string):Requirement[]{return children(rs,id).flatMap(r=>[r,...descendants(r.id)]);}
 function module(r:Requirement,send?:Requirement):Module{
  const all=descendants(r.id),direct=children(rs,r.id),kind:Module['kind']=/hero/i.test(r.placement)?'hero':/brand/i.test(r.placement)?'brands':/product rec|sku|bluecore/i.test(r.placement)?'products':/cat.*tiles|category/i.test(r.placement)?'categories':'unsupported';
  const unresolved:string[]=[];
  const items=direct.filter(x=>x.kind==='visual').map(x=>text(x,x.placement));
  const cutouts=kind==='categories'&&(/cutout/i.test(r.placement)||f.categoryTreatment==='Cutout grid')&&f.categoryTreatment!=='Photo bands';
  if(cutouts&&items.some(label=>!f.artwork?.[assetKey('category',label)]))unresolved.push('Reference cutouts or photographic layouts are illustrative until requested product cutouts are uploaded.');
  const brands=kind==='brands'?items:all.some(x=>x.placement==='Brand logo')?campaignBrands:[];
  if((kind==='brands'||all.some(x=>x.placement==='Brand logo'))&&(!brands.length||brands.some(label=>!brandKey(label)&&!f.artwork?.[assetKey('brand',label)])))unresolved.push('Supply brand selection or artwork for unrecognized brands.');
  if(kind==='products'&&[1,2,3,4].some(i=>!f.artwork?.['product:'+i]))unresolved.push('Supply Bluecore/SKU product images and recommendations.');
  if(kind==='unsupported')unresolved.push('No fixed layout configured for '+r.placement+'.');
  if(kind==='hero'&&f.referenceImagery===false&&!f.imageId)unresolved.push('No matching pursuit photo selected for photographic alternatives.');
  const copyReq=direct.find(x=>x.placement==='Support copy');
  let support=text(copyReq,f.support);
  if(support===f.support&&/final|today|tdy|tomorrow|tmr/i.test(r.phase))support=/final/i.test(r.phase)?'Last call for extra savings. Use '+f.code+' before the offer ends.':/tomorrow|tmr/i.test(r.phase)?'Your extra savings end tomorrow. Get set for what’s next.':'Your extra savings end today. Gear up before it’s gone.';
  if(copyReq&&!support)unresolved.push('Write hero support copy in the copy review.');
  return {id:r.id,label:r.placement,kind,phase:r.phase,banner:text(send?children(rs,send.id).find(x=>x.placement==='Top banner'):undefined,`Extra ${f.offer} Off Sale Prices`),cta:text(direct.find(x=>x.placement==='CTA'),f.cta),support,heading:text(direct.find(x=>x.placement==='Headline'),kind==='categories'?'Gear Up for Your Next Adventure':kind==='brands'?/no\s*%/i.test(r.placement)?'Shop Top Brands':`Extra ${f.offer} Off Top Brands`:`Extra ${f.offer} Off Your Top Picks`),items,brands,cutouts,requirementIds:[r.id,...all.map(x=>x.id)],unresolved};
 }
 function cplpTiles(id:string,phase:string,categories:{label:string;id:string}[],ids:string[]){
  for(const c of [...new Map(categories.map(c=>[c.label,c])).values()])for(const viewport of ['Desktop','Mobile'] as const)assets.push({id:id+'-'+assetKey('category',c.label)+(viewport==='Mobile'?'-mobile':''),channel:'Site',placement:'CPLP Tile',phase,category:c.label,viewport,width:viewport==='Mobile'?375:1440,height:viewport==='Mobile'?160:480,modules:[],requirementIds:[...ids,c.id],unresolved:[]});
 }
 for(const r of rs.filter(x=>!x.parentId)){
  if(r.kind!=='visual'){
   let value=text(r);let unresolved=false;
   if(!value){if(r.channel==='Affiliate')value=`Extra ${f.offer} off ${f.qualifier.toLowerCase()} with code ${f.code}. ${f.dates}.`;
    else if(r.channel==='Operations')value=`Coupon: ${f.code}\nOffer: Extra ${f.offer} off ${f.qualifier.toLowerCase()}\nDates: ${f.dates}\n${r.details??''}`;
    else if(r.channel==='Paid Social')value=`Extra ${f.offer} off ${f.qualifier.toLowerCase()}. Use ${f.code}. ${f.dates}. ${f.cta}.`;
    else {value='INPUT REQUIRED — '+r.placement;unresolved=true;}}
   handoff.push({id:r.id,label:[r.channel,r.placement].join(' / '),text:value,unresolved});continue;
  }
  if(r.channel==='Email'&&(r.placement==='Full email'||/^(Email|Email deliverables)$/i.test(r.placement))){
   const starter=r.placement!=='Full email';
   const modules=children(rs,r.id).filter(x=>x.kind==='visual').map(x=>module(x,r));
   if(starter){
    const note='Email requested without send dates/count or sections: one desktop/mobile starter email uses the campaign hero, CTA and standard header/footer. Confirm the email scope; no merchandise sections or additional sends inferred.';
    const hero=module({...r,id:r.id+'-starter-hero',placement:'Hero'},r);hero.requirementIds=[r.id];hero.unresolved.push(note);modules.push(hero);issues.push(note);
    handoff.push({id:r.id+'-scope',label:'Email / Unspecified scope — starter draft',text:note,unresolved:true});
   }
   for(const viewport of ['Desktop','Mobile'] as const)assets.push({id:r.id+(viewport==='Mobile'?'-mobile':''),viewport,channel:r.channel,placement:starter?'Starter email · scope unconfirmed':r.placement,phase:r.phase,width:viewport==='Mobile'?375:1200,height:0,modules,requirementIds:[r.id,...descendants(r.id).map(x=>x.id)],unresolved:modules.flatMap(m=>m.unresolved).concat(modules.length?[]:['No email modules found.'])});
   handoff.push({id:r.id+'-subject',label:'Email / '+r.phase+' / Subject + preheader (editable template copy)',text:`Subject: ${text(children(rs,r.id).find(x=>x.placement==='Top banner'),`Extra ${f.offer} Off`)}\nPreheader: ${f.qualifier}. Use ${f.code}. ${f.dates}.`,unresolved:false});
  }else if(r.channel==='Site'){
   const specs:Record<string,[number,number]>={'HP Hero':[1440,920],GT:[1414,164],CB:[1414,239],'CPLP Tile':[1440,480],'PLP/PDP Badging':[364,100],'PLP Badging':[364,100],'PDP Badging':[632,108]};
   const size=specs[r.placement];if(!size){issues.push('No layout for '+r.placement);continue;}
   if(r.placement==='CPLP Tile'){
    const categories=categoryLinks.length?categoryLinks.map(c=>({label:text(c),id:c.id})):rs.filter(c=>c.kind==='visual'&&rs.some(p=>p.id===c.parentId&&/cat.*tiles/i.test(p.placement))).map(c=>({label:c.placement,id:c.id}));
    if(!categories.length){issues.push('CPLP tiles require category labels.');continue;}
    cplpTiles(r.id,r.phase,categories,[r.id]);
    continue;
   }
   const placements=r.placement==='PLP/PDP Badging'?['PLP Badging','PDP Badging']:[r.placement];
   for(const placement of placements){const [width,height]=specs[placement]??size;
    const base={id:r.id+(placements.length>1?'-'+placement.slice(0,3):''),channel:r.channel,placement,phase:r.phase,width,height,modules:[] as Module[],requirementIds:[r.id],unresolved:(f.referenceImagery===false&&!f.imageId&&/Hero/.test(placement))?['No matching pursuit photo selected.']:[]};
    assets.push({...base,viewport:'Desktop'});
    assets.push({...base,id:base.id+'-mobile',viewport:'Mobile',width:375,height:placement==='HP Hero'?680:placement==='GT'?144:placement==='CB'?200:96});
    if(placement==='HP Hero')assets.push({...base,id:base.id+'-desktop-context',viewport:'Desktop',width:1440,height:0,preview:'Home'});
    if(placement==='HP Hero'||/Badging/.test(placement))assets.push({...base,id:base.id+'-context',viewport:'Mobile',width:411,height:0,preview:placement==='HP Hero'?'Home':placement.startsWith('PDP')?'PDP':'PLP'});
   }
  }else if(r.channel==='Paid Social'){
   if(!f.socialFormats.length){issues.push('Paid social: choose requested formats in the review; no dimensions inferred.');continue;}
   for(const format of [...new Set(f.socialFormats)])assets.push({id:r.id+'-'+format.toLowerCase(),channel:r.channel,placement:format,phase:r.phase,width:1080,height:format==='Story'?1920:format==='Portrait'?1350:1080,modules:[],requirementIds:[r.id],unresolved:f.referenceImagery!==false||f.imageId?[]:['No matching pursuit photo selected.']});
  }else issues.push('No configured layout for '+r.channel+' / '+r.placement);
 }
 // Category links define the campaign landing-page navigation even when a brief
 // omits the literal "CPLP Tile" heading. Keep their original evidence IDs.
 if(categoryLinks.length&&!assets.some(a=>a.category)){
  cplpTiles('site-cplp-derived','Campaign',categoryLinks.map(c=>({label:text(c),id:c.id})),[]);
  issues.push('CPLP desktop/mobile category tiles and page preview derived from the requested CPLP text links.');
 }
 const categories=assets.filter(a=>a.category&&a.viewport==='Mobile');
 if(categories.length)assets.push({id:'site-cplp-context',channel:'Site',placement:'CPLP landing page',phase:'Campaign',viewport:'Mobile',preview:'CPLP',width:411,height:0,modules:[],requirementIds:[...new Set(categories.flatMap(a=>a.requirementIds))],unresolved:[]});
 issues.push('Finished-reference imagery and merchandise are illustrative until approved. Homepage context includes reference storefront content outside campaign slots.');
 const represented=new Set([...assets.flatMap(a=>a.requirementIds),...handoff.map(x=>x.id)]);
 for(const r of rs)if(!represented.has(r.id))issues.push('Unbuilt requirement: '+r.id+' — '+r.placement);
 const blockingIssues=[...issues.filter(i=>/^Unbuilt requirement:|No (?:configured )?layout for|Email module has no identified send|CPLP tiles require|Unrecognized (?:inline )?site placement|Requested channel needs interpretation/.test(i))];
 for(const a of assets.filter(a=>a.channel==='Email'&&a.viewport==='Desktop')){
  if(!a.modules.length)blockingIssues.push('Email '+a.phase+' has no recognized sections. Check its Section headings.');
  for(const m of a.modules)if(m.kind==='unsupported')blockingIssues.push('Unmapped email section: '+a.phase+' / '+m.label);
 }
 const styleSeed=f.styleSeed?.trim()||String(hashSeed([f.name,f.offer,f.code,f.dates,f.pursuit].join('|')));
 const exploration=explorationSet(styleSeed);
 const styles=styleSet(styleSeed,f.imageId,matchingImages(f.pursuit).map(i=>i.id),f.varyImages??true).map((s,i)=>({...s,accent:exploration[i].accent,line:exploration[i].line,circle:exploration[i].circle,backing:exploration[i].paper}));
 return {fields:JSON.parse(JSON.stringify(f)),briefText,sourceFingerprint:parsed.sourceFingerprint,assets,handoff,requirements:rs,issues:[...new Set(issues)],blockingIssues:[...new Set(blockingIssues)],inputs:[...new Set(parsed.inputs.filter(i=>!(/Category product cutouts/.test(i.label)&&assets.flatMap(a=>a.modules).filter(m=>m.kind==='categories'&&m.cutouts).every(m=>m.items.every(label=>f.artwork?.[assetKey('category',label)])))&&!(/Product recommendation SKUs/.test(i.label)&&[1,2,3,4].every(n=>f.artwork?.['product:'+n]))&&!(/Paid-social formats/.test(i.label)&&f.socialFormats.length)&&!(/Approved brand artwork/.test(i.label)&&campaignBrands.length&&campaignBrands.every(label=>brandKey(label)||f.artwork?.[assetKey('brand',label)]))).map(i=>i.label))],alternatives:EXPLORATION_NAMES.map((name,i)=>`${i+1} · ${name}`),styles,exploration,styleSeed};
}
export function assertBuildable(plan:Plan){if(plan.blockingIssues.length)throw Error('Build paused: requested outputs are not mapped. No artwork created.\n'+plan.blockingIssues.join('\n'));}
