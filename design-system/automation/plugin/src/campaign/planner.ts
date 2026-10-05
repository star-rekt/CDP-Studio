import {campaignSupport,promotionCopy,phaseSupportCopy,type CampaignKind} from './support';
import {extractBrief} from './brief';
import type {Requirement} from './types';
import gallery from '../config/gallery.json';
import {assetKey,brandKey,validateArtwork,type Artwork} from './media';
import {styleSet,hashSeed,type StyleSpec} from './variation';
import {EXPLORATION_NAMES,explorationSet,type Exploration} from './exploration';

export const PURSUITS=['hike','camp','ski','travel','lifestyle','climb','bike','snowboard','trail-run'] as const;
export type Pursuit=typeof PURSUITS[number];
export type CampaignFields={name:string;offer:string;code:string;dates:string;qualifier:string;support:string;cta:string;pursuit:Pursuit;imageId:string;copy:Record<string,string>;socialFormats:string[];styleSeed?:string;varyImages?:boolean;referenceImagery?:boolean;artwork?:Record<string,Artwork>;categoryTreatment?:'Auto'|'Photo bands'|'Cutout grid'};
export type Draft={briefText:string;fields:CampaignFields};
export type Module={id:string;label:string;kind:'hero'|'categories'|'brands'|'products'|'unsupported';phase:string;banner:string;cta:string;support:string;heading:string;items:string[];brands:string[];cutouts:boolean;requirementIds:string[];unresolved:string[]};
export type Asset={id:string;channel:string;placement:string;phase:string;width:number;height:number;viewport?:'Desktop'|'Mobile';category?:string;preview?:'Home'|'PDP'|'PLP'|'CPLP';modules:Module[];requirementIds:string[];unresolved:string[]};
/** Which layout a named email section maps to. Matched on the words marketers
 *  actually use, so anything the brief parser accepted as a module also lands on
 *  a layout here. An unrecognised name falls back to a hero, which renders its
 *  copy, rather than to a kind that refuses to build. */
export function moduleKind(placement:string):Module['kind']{
 const s=placement.toLowerCase();
 if(/hero|banner/.test(s))return 'hero';
 if(/brand/.test(s))return 'brands';
 if(/product rec|recommend|sku|bluecore|best ?seller|top pick|featured product/.test(s))return 'products';
 if(/cat(?:egory)? tiles?|categor|cutout/.test(s))return 'categories';
 return 'unsupported';
}

/** A hero for a send whose brief named no sections. Every string is visibly a
 *  placeholder so a reviewer can see what the brief did not supply. */
function placeholderHero(a:{id:string;phase:string},f:CampaignFields,ctype?:CampaignKind):Module{
 const vals=copyValues(f);
 return {id:a.id+'-placeholder-hero',label:'Hero (placeholder)',kind:'hero',phase:a.phase,
  banner:promotionCopy(ctype,'heroBanner',vals),cta:f.cta||'Shop Now',
  support:'TK — support copy not supplied in the brief.',
  heading:promotionCopy(ctype,'heroHeading',vals),items:[],brands:[],cutouts:false,
  requirementIds:[],unresolved:['Email '+a.phase+': sections not named in the brief; hero copy is placeholder.']};
}
export type Plan={fields:CampaignFields;briefText:string;sourceFingerprint:string;assets:Asset[];handoff:{id:string;label:string;text:string;unresolved:boolean}[];requirements:Requirement[];issues:string[];blockingIssues:string[];inputs:string[];alternatives:string[];styles:StyleSpec[];exploration:Exploration[];styleSeed:string};
const children=(rs:Requirement[],id:string)=>rs.filter(r=>r.parentId===id);
/** The substitution values the authored copy templates name. The lowercased
 *  qualifier is a second placeholder rather than a transform here, so sentence
 *  casing stays a copy decision in the data. */
const copyValues=(f:CampaignFields)=>({offer:f.offer,saleName:f.name,code:f.code,dates:f.dates,qualifier:f.qualifier,qualifierLower:f.qualifier.toLowerCase(),cta:f.cta});
export function matchingImages(pursuit:Pursuit){return gallery.images.filter(i=>(i.pursuits as string[]).includes(pursuit));}
export function readDraft(briefText:string):Draft{
 const map=extractBrief(briefText);
 // Clipboard text may contain plain, bold or inline labels. Preserve the original
 // brief for coverage/evidence; normalize only the field-extraction view.
 const lines=briefText.replace(/\r\n?/g,'\n').split('\n').map(line=>line
  .replace(/&(?:#x20|#32|nbsp|#160);/gi,' ').replace(/[\u200B-\u200D\uFEFF]/g,'')
  .replace(/\*\*/g,'').replace(/^\s*#{1,6}\s+/,'').replace(/^\s*[-*·]\s+/,'').trim());
 const label=/^(Sale Name|Sale Type|Offer|Code|Coupon Code|Dates|Categories|Brands|CTA|Site Assets|HP Hero|GT|CB|Email|Category)\s*:?(?:\s*)$/i;
 // The brief's vocabulary is open, so the line beneath a label is only that
 // label's value when it does not itself declare a field. A guard built from the
 // list above hands "Merch Notes: see the attached deck" over as the coupon, so
 // the shape is what rejects it: a short titled prefix followed by a colon.
 const declaration=/^[A-Za-z][A-Za-z&/]*(?:\s+[A-Za-z&/]+){0,2}\s*:(?:\s|$)/;
 const section=(name:string)=>{
  const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const inline=new RegExp('^'+escaped+'\\s*:\\s*(.*)$','i');
  for(let i=0;i<lines.length;i++){
   const sameLine=lines[i].match(inline),own=sameLine?.[1].trim();
   if(own)return own;
   // An empty inline value is NOT proof the field is empty: a brief pasted out of
   // a doc leaves the colon on the label and puts the value on the line beneath.
   // Returning '' here emptied every field of that shape; reading the next line
   // unconditionally shipped "Dates: 10/2 - 10/5" as the coupon. Its shape decides.
   if(!sameLine&&lines[i].replace(/:\s*$/,'').toLowerCase()!==name.toLowerCase())continue;
   const next=lines.slice(i+1).find(line=>line.length>0);
   if(next&&!label.test(next)&&!declaration.test(next))return next;
   if(sameLine)return '';
  }
  return '';
 };
 const support=campaignSupport(briefText);
 const percentage=section('Offer').match(/\d+(?:\.\d+)?%/)?.[0]??briefText.match(/extra\s+(\d+(?:\.\d+)?%)/i)?.[1]??'';
 // An offer the lockup cannot set as a percentage -- Spend & Save, dollar-off --
 // carries visible placeholder copy so the brief builds and the report says what
 // to replace. A declared percentage still wins over the placeholder.
 const offer=percentage||support.placeholderOffer?.shows||'';
 const categories=section('Categories');
 const pursuit:Pursuit=/fall|autumn/i.test(briefText)?'hike':/ski|snow/i.test(categories)?'ski':/camp/i.test(categories)?'camp':'hike';
 const code=section('Code')||section('Coupon Code')||briefText.match(/(?:use|using|with)\s+(?:coupon\s+)?code\s*[:—–-]?\s*([A-Z0-9][A-Z0-9_-]*\d[A-Z0-9_-]*)\b/i)?.[1]||briefText.match(/coupon required\s*[—–:-]\s*([A-Z0-9][A-Z0-9_-]*\d[A-Z0-9_-]*)\b/i)?.[1]||'';
 const heroCTA=map.requirements.find(r=>r.placement==='CTA'&&map.requirements.some(p=>p.id===r.parentId&&p.placement==='Hero'));
 // A promotion whose copy is built around {saleName} must not borrow the
 // bump-shaped fallback below: it wrote "<CODE> Bump" into the headlines,
 // subject line and CTA of a named sale. Its Sale Type is its name; with no
 // Sale Type either, the unfilled placeholder stays visible.
 const saleType=section('Sale Type');
 const name=section('Sale Name')||promotionCopy(support.campaignType,'nameFallback',saleType?{saleType}:{})||(code?code+' Bump':'Bump campaign');
 const cta=heroCTA?.expectedText||section('CTA')||(offer?promotionCopy(support.campaignType,'ctaFallback',{offer,saleName:name}):'Shop the sale');
 const copy=Object.fromEntries(map.requirements.filter(r=>r.expectedText).map(r=>[r.id,r.expectedText!]));
 return {briefText,fields:{name,offer,code,dates:section('Dates'),qualifier:briefText.match(/extra\s+\d+(?:\.\d+)?%\s+off\s+(select[^\n,.—“”(]+?)(?=\s+using|\s+with|[\n,.—“”(]|$)/i)?.[1]?.trim()||'Select styles',support:/fall|autumn/i.test(briefText)?'Cooler days. More reasons to get outside. Gear up for the season.':'More adventure starts here. Find your next favorite gear.',cta,pursuit,imageId:matchingImages(pursuit)[0]?.id??'',copy,socialFormats:map.requirements.some(r=>r.channel==='Paid Social')?['Square','Portrait','Story']:[],artwork:{},categoryTreatment:'Auto',styleSeed:String(hashSeed([section('Sale Name'),offer,code,section('Dates'),categories].join('|'))),varyImages:true,referenceImagery:true}};
}
export function planCampaign(draft:Draft):Plan{
 const {fields:f,briefText}=draft;
 const support=campaignSupport(briefText);
 const ctype=support.campaignType;
 if(!f)throw Error('Campaign fields are missing. Read the brief first.');
 // The percentage rules belong to an offer that claims a percentage. Matching the
 // placeholder by its exact text refused the build the moment an author corrected
 // the dollar figure -- the likeliest edit on a Spend & Save brief.
 const placeholderOffer=support.placeholderOffer&&!/%/.test(f.offer??'')?support.placeholderOffer:undefined;
 // A named or flash sale routinely runs with no coupon at all, which is why
 // campaignSupport reports expectsCode false for them. Demanding one refused a
 // legitimate holiday brief outright; where no code is expected it is not even a
 // note. Only a promotion whose artwork carries a code still requires one.
 const missing=[!f.name?.trim()?'campaign name':'',!placeholderOffer&&!f.offer?.trim()?'percentage offer':'',support.expectsCode!==false&&!f.code?.trim()?'coupon code':'',!f.dates?.trim()?'date copy':''].filter(Boolean);
 if(missing.length)throw Error('Missing Bump campaign fields: '+missing.join(', ')+'.');
 if(!placeholderOffer){
  if(!/^\d+(?:\.\d+)?%$/.test(f.offer))throw Error('Bump offer must be a percentage such as 20%.');
  if(Number(f.offer.slice(0,-1))<=0||Number(f.offer.slice(0,-1))>=100)throw Error('Use an offer above 0% and below 100%.');
 }
 if(!PURSUITS.includes(f.pursuit)||!Array.isArray(f.socialFormats)||f.socialFormats.some(v=>!['Square','Portrait','Story'].includes(v)))throw Error('Choose supported pursuit and social formats.');
 for(const [key,value] of Object.entries(f)){if(typeof value==='string'&&value.length>500)throw Error('Campaign field too long: '+key);}
 if(!f.copy||typeof f.copy!=='object'||Object.values(f.copy).some(v=>typeof v!=='string'||v.length>2000))throw Error('Invalid copy fields.');
 if(f.imageId&&!matchingImages(f.pursuit).some(i=>i.id===f.imageId))throw Error('Choose a photo matching the selected pursuit, or no photo.');
 if(f.styleSeed!==undefined&&(typeof f.styleSeed!=='string'||f.styleSeed.length>80))throw Error('Use a style seed of up to 80 characters.');
 if(f.referenceImagery!==undefined&&typeof f.referenceImagery!=='boolean')throw Error('Invalid reference imagery option.');
 if(f.varyImages!==undefined&&typeof f.varyImages!=='boolean')throw Error('Invalid image variation option.');
 validateArtwork(f.artwork);
 if(f.categoryTreatment&&!['Auto','Photo bands','Cutout grid'].includes(f.categoryTreatment))throw Error('Choose a supported category treatment.');
 const vals=copyValues(f);
 const parsed=extractBrief(briefText),rs=parsed.requirements,assets:Asset[]=[],handoff:Plan['handoff']=[],issues=parsed.issues.map(i=>i.message);
 // Report what was actually built, which is the author's own text once they have
 // typed over the placeholder.
 if(placeholderOffer)issues.push(placeholderOffer.reason+' Built as placeholder copy reading "'+(f.offer.trim()||placeholderOffer.shows)+'" — replace the offer before handoff.');
 const campaignBrands=[...new Set(rs.filter(r=>r.kind==='visual'&&rs.some(p=>p.id===r.parentId&&/brand tiles/i.test(p.placement))).map(r=>r.placement))];
 const categoryLinks=rs.filter(r=>r.placement.startsWith('CPLP text link:'));
 const text=(r:Requirement|undefined,fallback='')=>r?(f.copy[r.id]??r.expectedText??fallback):fallback;
 function descendants(id:string):Requirement[]{return children(rs,id).flatMap(r=>[r,...descendants(r.id)]);}
 function module(r:Requirement,send?:Requirement):Module{
  const all=descendants(r.id),direct=children(rs,r.id),kind:Module['kind']=moduleKind(r.placement);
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
  // The closing-window line is authored data now. Concatenating the coupon in here
  // wrote "Use  before the offer ends." for a promotion that expects no code, and
  // held three copy decisions as literals in the planner besides.
  if(support===f.support)support=phaseSupportCopy(r.phase,vals)||support;
  if(copyReq&&!support)unresolved.push('Write hero support copy in the copy review.');
  // Each kind heads itself from its own authored slot. A hero fell through to
  // productsHeading, so a named sale's hero read "Memorial Day Sale: Your Top
  // Picks" over no product recommendations at all.
  return {id:r.id,label:r.placement,kind,phase:r.phase,banner:text(send?children(rs,send.id).find(x=>x.placement==='Top banner'):undefined,promotionCopy(ctype,'emailTopBanner',vals)),cta:text(direct.find(x=>x.placement==='CTA'),f.cta),support,heading:text(direct.find(x=>x.placement==='Headline'),kind==='hero'?promotionCopy(ctype,'heroHeading',vals):kind==='categories'?promotionCopy(ctype,'categoryHeading',vals):kind==='brands'?/no\s*%/i.test(r.placement)?promotionCopy(ctype,'brandsHeadingNoPercent',vals):promotionCopy(ctype,'brandsHeading',vals):promotionCopy(ctype,'productsHeading',vals)),items,brands,cutouts,requirementIds:[r.id,...all.map(x=>x.id)],unresolved};
 }
 function cplpTiles(id:string,phase:string,categories:{label:string;id:string}[],ids:string[]){
  for(const c of [...new Map(categories.map(c=>[c.label,c])).values()])for(const viewport of ['Desktop','Mobile'] as const)assets.push({id:id+'-'+assetKey('category',c.label)+(viewport==='Mobile'?'-mobile':''),channel:'Site',placement:'CPLP Tile',phase,category:c.label,viewport,width:viewport==='Mobile'?375:1440,height:viewport==='Mobile'?160:480,modules:[],requirementIds:[...ids,c.id],unresolved:[]});
 }
 for(const r of rs.filter(x=>!x.parentId)){
  if(r.kind!=='visual'){
   let value=text(r);let unresolved=false;
   if(!value){if(r.channel==='Affiliate')value=promotionCopy(ctype,'affiliate',vals);
    else if(r.channel==='Operations')value=promotionCopy(ctype,'operations',vals)+'\n'+(r.details??'');
    else if(r.channel==='Paid Social')value=promotionCopy(ctype,'paidSocial',vals);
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
   handoff.push({id:r.id+'-subject',label:'Email / '+r.phase+' / Subject + preheader (editable template copy)',text:`Subject: ${text(children(rs,r.id).find(x=>x.placement==='Top banner'),promotionCopy(ctype,'emailSubject',vals))}\nPreheader: ${promotionCopy(ctype,'emailPreheader',vals)}`,unresolved:false});
  }else if(r.channel==='Site'){
   const specs:Record<string,[number,number]>={'HP Hero':[1440,920],GT:[1414,164],CB:[1414,239],'CPLP Tile':[1440,480],'PLP/PDP Badging':[364,100],'PLP Badging':[364,100],'PDP Badging':[632,108]};
   const size=specs[r.placement];if(!size){issues.push('No layout for '+r.placement);continue;}
   if(r.placement==='CPLP Tile'){
    const categories=categoryLinks.length?categoryLinks.map(c=>({label:text(c),id:c.id})):rs.filter(c=>c.kind==='visual'&&rs.some(p=>p.id===c.parentId&&/cat.*tiles/i.test(p.placement))).map(c=>({label:c.placement,id:c.id}));
    if(!categories.length){
     // CPLP tiles were requested but the brief names no CPLP text links. Fall
     // back to the Categories field, and to a visible placeholder if that is
     // empty too: a tile carrying 'Category TK' is reviewable, and refusing the
     // whole build over a missing label is not.
     const fromBrief=(briefText.match(/^\s*Categories\s*(?::[ \t]*(.+)|\n\s*([^\n]+))/im)||[]);
     const fallback=((fromBrief[1]??fromBrief[2]??'').split(/,\s*/).map(c=>c.trim()).filter(Boolean))
      .map((c:string,i:number)=>({label:c,id:r.id+'-cat'+i}));
     const placeholder=[{label:'Category TK',id:r.id+'-cat-placeholder'}];
     const use=fallback.length?fallback:placeholder;
     issues.push(fallback.length
      ?'CPLP tiles: no CPLP text links in the brief; used the Categories list ('+fallback.map((c:{label:string})=>c.label).join(', ')+').'
      :'CPLP tiles: no category labels in the brief; built one tile with placeholder copy.');
     categories.push(...use);
    }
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
  // A brief that names no modules is not a reason to refuse the run. Give the
  // send a hero carrying placeholder copy, build it, and say what was filled in
  // -- a reviewable board tells the author what to supply; an error does not.
  if(!a.modules.length){
   a.modules.push(placeholderHero(a,f,ctype));
   issues.push('Email '+a.phase+': no sections named in the brief. Built a hero with placeholder copy — replace it or add the sections.');
  }
  for(const m of a.modules)if(m.kind==='unsupported'){
   m.kind='hero';
   m.unresolved.push('Section name not recognised; built as a hero. Rename it or confirm the layout.');
   issues.push('Email '+a.phase+' / '+m.label+': section name not recognised, built as a hero with its own copy.');
  }
 }
 const styleSeed=f.styleSeed?.trim()||String(hashSeed([f.name,f.offer,f.code,f.dates,f.pursuit].join('|')));
 const exploration=explorationSet(styleSeed);
 const styles=styleSet(styleSeed,f.imageId,matchingImages(f.pursuit).map(i=>i.id),f.varyImages??true).map((s,i)=>({...s,accent:exploration[i].accent,line:exploration[i].line,circle:exploration[i].circle,backing:exploration[i].paper}));
 return {fields:JSON.parse(JSON.stringify(f)),briefText,sourceFingerprint:parsed.sourceFingerprint,assets,handoff,requirements:rs,issues:[...new Set(issues)],blockingIssues:[...new Set(blockingIssues)],inputs:[...new Set(parsed.inputs.filter(i=>!(/Category product cutouts/.test(i.label)&&assets.flatMap(a=>a.modules).filter(m=>m.kind==='categories'&&m.cutouts).every(m=>m.items.every(label=>f.artwork?.[assetKey('category',label)])))&&!(/Product recommendation SKUs/.test(i.label)&&[1,2,3,4].every(n=>f.artwork?.['product:'+n]))&&!(/Paid-social formats/.test(i.label)&&f.socialFormats.length)&&!(/Approved brand artwork/.test(i.label)&&campaignBrands.length&&campaignBrands.every(label=>brandKey(label)||f.artwork?.[assetKey('brand',label)]))).map(i=>i.label))],alternatives:EXPLORATION_NAMES.map((name,i)=>`${i+1} · ${name}`),styles,exploration,styleSeed};
}
export function assertBuildable(plan:Plan){if(plan.blockingIssues.length)throw Error('Build paused: requested outputs are not mapped. No artwork created.\n'+plan.blockingIssues.join('\n'));}
