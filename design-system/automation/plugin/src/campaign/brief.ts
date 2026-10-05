import type {Requirement} from './types';
export const BRIEF_VERSION='sac-brief-v1';
export type SourceSpan={start:number;end:number;line:number};
export type BriefBlock={id:string;heading:string;text:string;source:SourceSpan;disposition:'context'|'requirements'|'needs-interpretation';requirementIds:string[]};
export type InputNeed={id:string;label:string;sourceQuote:string;source:SourceSpan;requirementIds:string[];state:'unresolved'};
export type BriefMap={version:string;sourceFingerprint:string;requirements:Requirement[];blocks:BriefBlock[];inputs:InputNeed[];issues:{blockId:string;message:string}[];status:'structured-draft';requiresSemanticReview:true};
const clean=(s:string)=>s.replace(/&(?:#x20|#32|nbsp|#160);/gi,' ').trim().replace(/^#{1,6}\s+/,'').replace(/^[-*·]\s+/,'').replace(/\*\*/g,'').replace(/:\s*$/,'').trim();
const slug=(s:string)=>s.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,65)||'item';
function hash(s:string){let a=2166136261;for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),16777619);return (a>>>0).toString(16);}
const sendPattern=/^(?:E|Email)\s*\d+\s*[:\-–—]\s*(.+)$/i;
/** The vocabulary an email module is named with. Briefs are written by marketers
 *  in whatever form suits the campaign, so a module is recognised by the words it
 *  uses, with or without a numbered "Section" prefix. Deliberately excludes bare
 *  "banner", "header" and "category", which name site placements, not modules. */
const MODULE_WORDS=/\b(hero|cutouts?|cat(?:egory)? tiles?|brand tiles?|brand logos?|product recs?|recommendations?|bluecore|skus?|best ?sellers?|top picks?|top brands?)\b/i;
/** Site placements keep their own meaning. "HP Hero" is the one ambiguous case:
 *  outside a send it is the homepage hero, inside one it is the email hero. */
const SITE_PLACEMENTS=/^(?:HP Hero|GT|CB|PLP\/PDP Badging|Site Assets|Site Asset Notes|CPLP Tile|Email|Emails)$/i;
/** An explicitly numbered section, e.g. "Section 2 - Brand Tiles". This form is
 *  unambiguous, so it counts as a module even with no send open -- which is how
 *  an orphan section gets reported rather than silently dropped. */
function numberedSection(h:string):string|undefined{
 const text=clean(h);
 if(!text||text.length>90)return undefined;
 const m=text.match(/^(?:section|module|sec)\s*\d+\s*[:\-–—.)]?\s*(.*)$/i);
 return m?(m[1].trim()||'Hero'):undefined;
}
/** The name of an email module, however the heading is written, or undefined. */
function moduleHeading(h:string,inSend=false):string|undefined{
 const text=clean(h);
 if(!text||text.length>90)return undefined;
 const site=heading(h);
 if(SITE_PLACEMENTS.test(site)&&!(inSend&&/^HP Hero$/i.test(site)))return undefined;
 if(inSend&&/^HP Hero$/i.test(site))return 'Hero';
 const numbered=text.match(/^(?:section|module|sec)\s*\d+\s*[:\-–—.)]?\s*(.*)$/i);
 if(numbered)return numbered[1].trim()||'Hero';
 // Without a "Section" prefix, only a short unpunctuated noun phrase counts.
 // A line like "Extra 20% Off Your Top Picks" is a module's own headline copy,
 // not the module's name, and treating it as a heading split real modules apart.
 if(/%|\bextra\b|[.!?]/i.test(text)||text.split(/\s+/).length>5)return undefined;
 return MODULE_WORDS.test(text)?text:undefined;
}
function heading(raw:string){
 const h=clean(raw).replace(/\s*(?:\([x×]\s*\d+\)|[x×]\s*\d+)$/i,'');
 if(/^(?:HP )?Hero$/i.test(h))return 'HP Hero';
 if(/^Global Text(?: Banner)?$/i.test(h))return 'GT';
 if(/^Campaign Banner$/i.test(h))return 'CB';
 if(/^PLP\s*(?:&|and|\/)\s*PDP Badging$/i.test(h))return 'PLP/PDP Badging';
 if(/^Site Assets Requested$/i.test(h))return 'Site Assets';
 if(/^Emails$/i.test(h))return 'Email';
 return h;
}
const contextHeadings=/^(?:CLAUDE INFO|ADDITIONAL INFO|Brief Owner(?: \(you\))?|Figma Board Link|Sale Type|Offer|Code|Dates|Categories|Brands|Sale Name|Category|Summary of Site Changes \/ Promo Overview|Campaign Synopsis|Key Messages|Merch Direction|Product Categories to Include|Campaign Details|Site Experience|Creative Direction)$/i;
const outputHeadings=/^(?:Channels? Assets Requested|Site Assets|HP Hero|Hero|GT|CB|PLP\/PDP Badging|PLP Badging|PDP Badging|CPLP Tile|CPLP Text Links|Main CPLP Rules Page|Affiliates?|Affiliate Text Link|Paid Social|Email|Coupon Code(?:\/Cart Logic| or Cart Logic)?|Cart Logic)$/i;
const placement=(s:string)=>/^(HP )?Hero$/i.test(s)?'HP Hero':s;
/** Preserve source offsets, including CRLF, without interpreting document content as instructions. */
export function segmentBrief(source:string):BriefBlock[]{
  const lines=source.match(/.*(?:\r\n|\n|$)/g)?.filter(Boolean)??[];
  const starts:{start:number;line:number;heading:string}[]=[{start:0,line:1,heading:'Preamble'}];let offset=0;
  // Once a send heading has appeared, later lines may name email modules. Before
  // that they are site copy, so keyword headings are not admitted there.
  let afterFirstSend=false;
  for(let i=0;i<lines.length;i++){
    const raw=lines[i].replace(/[\r\n]+$/,'');const h=heading(raw);
    const explicit=/^\s*#{1,6}\s+/.test(raw)||/^\s*\*\*[^*]+\*\*\s*:?(?:\s*)$/.test(raw);
    // Plain list items under Site Assets are not headings; plain placements with following phases are.
    const next=clean(lines.slice(i+1).find(l=>l.trim())??'');
    const output=outputHeadings.test(h)&&(!/^(HP Hero|Hero|GT|CB|PLP\/PDP Badging|CPLP Tile|Paid Social|Email|Affiliate Text Link|Coupon Code or Cart Logic)$/i.test(h)||sendPattern.test(next)||/^(Launch|Ends Today|\d+\s+(set|text)|$)/i.test(next)||(/^(HP Hero|GT|CB|PLP\/PDP Badging|CPLP Tile)$/i.test(h)&&(contextHeadings.test(heading(next))||heading(next)==='Site Asset Notes')));
    if(h&&((explicit&&h.length<180)||contextHeadings.test(h)||output||(/^(?:PLP|PDP).*Badging$/i.test(h)&&(/:\s*$/.test(raw)||/^Badging required/i.test(next)))||/^Site Asset Notes$/i.test(h)||sendPattern.test(h)||!!numberedSection(h)||(afterFirstSend&&!!moduleHeading(h,true)))){if(offset===0)starts[0]={start:0,line:i+1,heading:h};else starts.push({start:offset,line:i+1,heading:h});}
    if(h&&sendPattern.test(h))afterFirstSend=true;
    offset+=lines[i].length;
  }
  const occurrences=new Map<string,number>();
  return starts.map((s,i)=>{const key=slug(s.heading);const n=(occurrences.get(key)??0)+1;occurrences.set(key,n);const end=starts[i+1]?.start??source.length;return {id:`block-${key}-${n}`,heading:s.heading,text:source.slice(s.start,end),source:{start:s.start,line:s.line,end},disposition:'needs-interpretation',requirementIds:[]} as BriefBlock;}).filter(b=>b.text.trim());
}
export function extractBrief(source:string):BriefMap {
  if(typeof source!=='string'||!source.trim()||source.length>40000)throw Error('Supply briefText with 1–40,000 characters.');
  const blocks=segmentBrief(source),requirements:Requirement[]=[],inputs:InputNeed[]=[],issues:BriefMap['issues']=[];
  const counts=new Map<string,number>();
  let send:Requirement|undefined,module:Requirement|undefined;
  const firstHeroes=new Map<string,Requirement[]>();const pendingReuse:{r:Requirement;label:string;block:BriefBlock}[]=[];
  const body=(b:BriefBlock)=>b.heading==='Preamble'?b.text.trim():b.text.includes('\n')?b.text.slice(b.text.indexOf('\n')+1).trim():'';
  function evidence(b:BriefBlock,quote:string):SourceSpan {const at=b.text.indexOf(quote);const start=b.source.start+Math.max(0,at);return {start,end:start+quote.length,line:source.slice(0,start).split('\n').length};}
  function add(b:BriefBlock,base:string,r:Omit<Requirement,'id'|'sourceQuote'>,quote?:string):Requirement {
    const k=slug(base),n=(counts.get(k)??0)+1;counts.set(k,n);const id=k+(n>1?`-${n}`:'');
    const sourceQuote=quote??b.text.trim();const result:Requirement={...r,id,sourceQuote,source:evidence(b,sourceQuote),origin:'brief-explicit'};requirements.push(result);b.requirementIds.push(id);b.disposition='requirements';return result;
  }
  function input(b:BriefBlock,label:string,ids:string[],quote=b.text.trim()) {const id='input-'+slug(label)+'-'+hash(quote);const old=inputs.find(x=>x.id===id);if(old){old.requirementIds=[...new Set([...old.requirementIds,...ids])];return;}inputs.push({id,label,sourceQuote:quote,source:evidence(b,quote),requirementIds:ids,state:'unresolved'});}
  function site(b:BriefBlock,label:string,phases:string[]){for(const phase of phases)add(b,`site-${label}-${phase}`,{channel:'Site',placement:placement(label),phase,kind:'visual',details:body(b)});}
  function sub(b:BriefBlock,parent:Requirement,label:string,kind:Requirement['kind'],quote:string,expectedText?:string){return add(b,`${parent.id}-${label}`,{channel:parent.channel,placement:label,phase:parent.phase,kind,parentId:parent.id,...(expectedText===undefined?{}:{expectedText})},quote);}
  for(const b of blocks){
    const h=b.heading,t=body(b),lines=t.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    const sendMatch=h.match(sendPattern);
    // A numbered section is unambiguous anywhere. A keyword-only heading is only
    // a module once a send is open, because the same words appear in site copy.
    const moduleName=sendMatch?undefined:(numberedSection(h)??(send?moduleHeading(h,true):undefined));
    const moduleMatch=moduleName?[h,moduleName] as RegExpMatchArray:null;
    if(sendMatch){send=add(b,'email-'+sendMatch[1],{channel:'Email',placement:'Full email',phase:sendMatch[1],kind:'visual',details:t});module=undefined;const label='E'+h.match(/^(?:E|Email)\s*(\d+)/i)![1];send.details=`Source label ${label}. ${t}`;}
    else if(moduleMatch){if(!send){issues.push({blockId:b.id,message:'Email module has no identified send; retain for interpretation.'});continue;}module=add(b,`${send.id}-${moduleMatch[1]}`,{channel:'Email',placement:moduleMatch[1],phase:send.phase,kind:'visual',parentId:send.id,details:t});
      if(/hero/i.test(module.placement)){const label=send.details?.match(/^Source label (E\d+)\./)?.[1];if(label)firstHeroes.set(label,[...(firstHeroes.get(label)??[]),module]);}
      const reuse=t.match(/same as\s+(E\d+)/i);if(reuse)pendingReuse.push({r:module,label:reuse[1].toUpperCase(),block:b});
      if(/product recs|bluecore|skus/i.test(module.placement))input(b,'Product recommendation SKUs and imagery',[module.id]);
      if(/cutout/i.test(module.placement))input(b,'Category product cutouts',[module.id]);
      if(/brand tiles|brand logos/i.test(module.placement+' '+t))input(b,'Approved brand artwork',[module.id]);
      if(/hero/i.test(module.placement)){
        const copyLine=lines.find(line=>/^Copy:\s*/i.test(clean(line)));
        if(copyLine)sub(b,module,'Support copy','copy',copyLine);
        const designLine=lines.find(line=>/^Design:\s*/i.test(clean(line)));
        if(designLine){if(/brand logo/i.test(designLine))sub(b,module,'Brand logo','visual',designLine);if(/lock ?up/i.test(designLine))sub(b,module,'Offer lockup','visual',designLine);
          const cta=designLine.match(/\b(shop now|shop all)\s+CTA/i);if(cta&&!lines.some(l=>/^CTA:/i.test(clean(l))))sub(b,module,'CTA','copy',designLine,cta[1].replace(/\b\w/g,c=>c.toUpperCase()));}
      }
      for(const raw of lines){const value=clean(raw);
        const categories=value.match(/^Featured Categories:\s*(.+)$/i);
        if(categories){for(const part of categories[1].split(/\s*\|\s*/)){const item=part.replace(/^\*|\*$/g,'').trim();const q=raw.includes(item)?item:raw;sub(b,module,item,'visual',q);}continue;}
        const brandList=/brand tiles/i.test(module.placement)&&/[|,]/.test(value)&&! /^(CTA|Copy|Design|Example):|https?:/i.test(value);
        if(/product recs|bluecore|skus|brand tiles/i.test(module.placement)&&!brandList&&!value.includes('|')&&!/^(CTA|Copy|Design|Example|Featured Categories):/i.test(value)&&!/^https?:/.test(value))sub(b,module,'Headline','copy',raw,value);
        if(brandList){for(const part of value.split(/\s*[|,]\s*/)){const name=part.replace(/^\*|\*$/g,'').replace(/\s*\(FPO\)/gi,'').trim();sub(b,module,name,'visual',name);}}
      }
    }else{send=undefined;module=undefined;
      if(/^(HP Hero|Hero|GT|CB|PLP\/PDP Badging|PLP Badging|PDP Badging|CPLP Tile)$/i.test(h)){
        const phases=lines.filter(x=>/^(Launch|Sustain|Ends (?:Today|Tomorrow|Soon)|Final Hours?)$/i.test(clean(x))).map(clean);
        site(b,h,phases.length?phases:['Unspecified']);
        if(!phases.length)input(b,`${h} phase/delivery specification`,b.requirementIds);
      }else if(/^Site Assets$/i.test(h)){
        b.disposition='context';for(const line of lines){const label=heading(line);if(!outputHeadings.test(label)){issues.push({blockId:b.id,message:'Unrecognized site placement: '+label});continue;}if(!blocks.some(other=>other!==b&&placement(other.heading).toLowerCase()===placement(label).toLowerCase()))site(b,label,['Unspecified']);}
      }else if(/^CPLP Text Links$/i.test(h)){for(const line of lines)add(b,'site-cplp-link-'+clean(line),{channel:'Site',placement:'CPLP text link: '+clean(line),phase:'Unspecified',kind:'copy',expectedText:clean(line)},line);}
      else if(/^Main CPLP Rules Page$/i.test(h)){const r=add(b,'site-rules-destination',{channel:'Site',placement:'Main CPLP rules-page destination',phase:'Campaign',kind:'handoff',details:t});if(!/https?:\/\//.test(t))input(b,'CPLP destination URL',[r.id]);}
      else if(/^Affiliates?$|^Affiliate Text Link$/i.test(h)){add(b,'affiliate-text-link',{channel:'Affiliate',placement:'Text link',phase:'Campaign',kind:'copy',details:t});}
      else if(/^Paid Social$/i.test(h)){const ad=add(b,'paid-social-ad-set',{channel:'Paid Social',placement:'Ad set',phase:'Unspecified',kind:'visual',details:t});if(/copy/i.test(t))add(b,'paid-social-copy',{channel:'Paid Social',placement:'Ad copy',phase:'Unspecified',kind:'copy',details:t});input(b,'Paid-social formats and dimensions',[ad.id]);}
      else if(/^Coupon Code(?:\/Cart Logic| or Cart Logic)?$|^Cart Logic$/i.test(h)){add(b,'coupon-cart-handoff',{channel:'Operations',placement:'Coupon/cart handoff',phase:'Campaign',kind:'handoff',details:t});}
      else if(/^Email$/i.test(h)){b.disposition='context';if(!blocks.some(x=>sendPattern.test(x.heading)))add(b,'email-unspecified',{channel:'Email',placement:'Email deliverables',phase:'Unspecified',kind:'visual',details:t});}
      else if(/^Channels? Assets Requested$/i.test(h)){b.disposition='context';}
      else if(contextHeadings.test(h)||h==='Site Asset Notes'){b.disposition='context';}
      else if(/^#\s+/.test(b.text)&&(!t||lines.every(line=>/^(Brief Owner(?: \(you\))?|Figma Board Link):/i.test(clean(line))))){b.disposition='context';}
    }
    // Text slots belong to the current send/module, and remain independently addressable.
    const parent=module??send;
    if(parent)for(const raw of lines){const match=clean(raw).match(/^(TB|CTA):\s*(.+)$/i);if(match)sub(b,parent,match[1].toUpperCase()==='TB'?'Top banner':'CTA','copy',raw,/^callout\s+to\b/i.test(match[2])?undefined:match[2]);}
    if(/TBD|to be provided|request list|Aaron.s List/i.test(t))input(b,'Merchandise/category or brand selection',b.requirementIds);
  }
  // Inline placement summaries supplement detailed sections without duplicating their phases.
  for(const b of blocks)for(const raw of body(b).split(/\r?\n/)){
    const match=clean(raw).match(/^Site Placements:\s*(.+)$/i);if(!match)continue;
    for(const rawLabel of match[1].split(/\s*,\s*/)){const label=heading(rawLabel);if(!outputHeadings.test(label)){issues.push({blockId:b.id,message:'Unrecognized inline site placement: '+label});continue;}if(!requirements.some(r=>r.channel==='Site'&&r.placement===placement(label)))site(b,label,['Unspecified']);}
  }
  // Older briefs keep comma-separated landing-page links inside Merch Direction.
  for(const b of blocks)for(const raw of body(b).split(/\r?\n/)){
    const match=clean(raw).match(/^CPLP Text Links:\s*(.+)$/i);if(!match)continue;
    for(const item of match[1].split(/\s*[,|]\s*/).map(clean).filter(Boolean)){
      if(requirements.some(r=>r.placement.toLowerCase()===('CPLP text link: '+item).toLowerCase()))continue;
      add(b,'site-cplp-link-'+item,{channel:'Site',placement:'CPLP text link: '+item,phase:'Unspecified',kind:'copy',expectedText:item},raw.includes(item)?item:raw);
    }
  }
  // Channel summary is a minimum scope, even if a detailed section is missing.
  for(const b of blocks.filter(b=>/^Channels? Assets Requested$/i.test(b.heading))){for(const raw of body(b).split(/\r?\n/).map(s=>s.trim()).filter(Boolean)){
    const label=clean(raw);const channel=/affiliate/i.test(label)?'Affiliate':/paid social/i.test(label)?'Paid Social':/email/i.test(label)?'Email':/coupon|cart/i.test(label)?'Operations':undefined;
    if(!channel){issues.push({blockId:b.id,message:'Requested channel needs interpretation: '+label});continue;}
    if(!requirements.some(r=>r.channel===channel))add(b,`${channel}-requested`,{channel,placement:label,phase:'Unspecified',kind:channel==='Operations'?'handoff':channel==='Affiliate'?'copy':'visual',details:'Requested in channel summary; no detailed section found.'},raw);
  }}
  for(const reuse of pendingReuse){const targets=firstHeroes.get(reuse.label)??[],target=targets.length===1?targets[0]:undefined;if(target&&target.id!==reuse.r.id){
    reuse.r.dependsOn=[target.id];reuse.r.relation='derive-design-from';
    for(const original of requirements.filter(r=>r.parentId===target.id)){
      if(requirements.some(r=>r.parentId===reuse.r.id&&r.placement===original.placement))continue;
      const inherited={...original,id:slug(reuse.r.id+'-'+original.placement),parentId:reuse.r.id,phase:reuse.r.phase,origin:'derived-from-reuse' as const,dependsOn:[original.id],relation:'derive-design-from' as const,details:'Adapt the source design role to this send; follow the current send’s copy/urgency direction.'};
      requirements.push(inherited);reuse.block.requirementIds.push(inherited.id);
    }
  }else issues.push({blockId:reuse.block.id,message:'Unresolved or ambiguous design-reuse reference '+reuse.label});}
  for(const need of inputs)if(!need.requirementIds.length&&need.label==='Merchandise/category or brand selection')need.requirementIds=requirements.filter(r=>/categor|cutout|brand|PLP|CPLP/i.test(r.placement)).map(r=>r.id);
  for(const b of blocks)if(b.disposition==='needs-interpretation')issues.push({blockId:b.id,message:'Unclassified source block retained for interpretation: '+b.heading});
  return {version:BRIEF_VERSION,sourceFingerprint:hash(source),requirements,blocks,inputs,issues,status:'structured-draft',requiresSemanticReview:true};
}
/** Compare semantic requirements; source-line movement alone does not make a new deliverable. */
export function compareBriefs(before:string,after:string){
  const old=extractBrief(before),next=extractBrief(after);
  const semantic=(r:Requirement)=>{const {source,...rest}=r;return JSON.stringify(rest).replace(/\\r\\n/g,'\\n');};
  const oldById=new Map(old.requirements.map(r=>[r.id,r]));const nextIds=new Set(next.requirements.map(r=>r.id));
  return {fromFingerprint:old.sourceFingerprint,toFingerprint:next.sourceFingerprint,addedIds:next.requirements.filter(r=>!oldById.has(r.id)).map(r=>r.id),removedIds:old.requirements.filter(r=>!nextIds.has(r.id)).map(r=>r.id),changedIds:next.requirements.filter(r=>oldById.has(r.id)&&semantic(r)!==semantic(oldById.get(r.id)!)).map(r=>r.id),unchangedIds:next.requirements.filter(r=>oldById.has(r.id)&&semantic(r)===semantic(oldById.get(r.id)!)).map(r=>r.id)};
}

export function briefView(map:BriefMap,detail:'summary'|'requirements'|'full'='requirements'){
  if(detail==='full')return map;
  const {requirements,blocks,inputs,...rest}=map;
  const byChannel=Object.fromEntries([...new Set(requirements.map(r=>r.channel))].map(channel=>[channel,requirements.filter(r=>r.channel===channel).length]));
  return {...rest,summary:{requirements:requirements.length,byChannel,emailSends:requirements.filter(r=>r.channel==='Email'&&r.placement==='Full email').length},...(detail==='requirements'?{requirements:requirements.map(({sourceQuote,details,...r})=>r)}:{}),blocks:blocks.map(({text,...b})=>b),inputs:inputs.map(({sourceQuote,...input})=>input)};
}
