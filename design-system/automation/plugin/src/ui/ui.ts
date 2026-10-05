import {campaignSupport} from '../campaign/support';
import {nextFinishedSeed} from '../campaign/finished-layout';
import {VERSION} from '../shared/version';
import './ui.css';
import {readDraft,planCampaign,assertBuildable,matchingImages,PURSUITS,type Draft,type Pursuit} from '../campaign/planner';
import {assetKey,type Artwork} from '../campaign/media';
import {fetchProjectBrief,WRIKE_HOSTS,type WrikeHost} from '../integrations/wrike';
import {fetchReferenceBoards,parseReferenceLink,type ReferenceBoards} from '../integrations/figma-reference';
// The UI needs campaign names and the format list, never geometry. Importing
// dissection.ts pulled the whole 2MB corpus into the UI bundle as well as the
// main one, doubling the plugin for a panel that shows a sentence.
import referenceIndex from '../campaign/reference-index.json';
type RefIndexRow={fileKey:string;campaign:string;type:string;assets:number;types:string[];notDissected:string[]};
const dissectedAssets=(fileKey:string):{campaign:string;count:number;types:string[];notDissected:string[]}|null=>{
 const r=(referenceIndex as RefIndexRow[]).find(x=>x.fileKey===fileKey);
 return r?{campaign:r.campaign,count:r.assets,types:r.types,notDissected:r.notDissected}:null;};
import {RECREATE_BOARDS} from '../campaign/recreate-boards.json';
import type {MainToUi,UiToMain,SampleBox,SampleResult} from '../shared/messages';
import {hex,lum} from '../shared/measure';
const root=document.getElementById('app')!;
let token='',host:WrikeHost='www.wrike.com',hasToken=false,draft:Draft|undefined,raw='',link='',pending=false;
let figmaToken='',hasFigmaToken=false,refLinks='',references:ReferenceBoards[]=[],refsOpen=false;
// A dissected reference has no live-measured boards, so reporting
// `boards.length` printed "0 boards" for a reference that was fully loaded.
// What matters to the author is which formats will ground.
const refSummary=()=>references.length
 ? references.map(g=>{
    if(g.boards.length)return `${g.name??g.fileKey}: ${g.boards.length} board${g.boards.length===1?'':'s'} measured`;
    const d=dissectedAssets(g.fileKey);
    return d?`${d.campaign}: ${d.count} dissected asset${d.count===1?'':'s'} in ${d.types.length} format${d.types.length===1?'':'s'} (${d.types.join(', ')})`
            :`${g.name??g.fileKey}: nothing readable`;
   }).join(' · ')
 : '';
const send=(m:UiToMain)=>parent.postMessage({pluginMessage:m},'*');
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;}
function button(text:string,fn:()=>void,primary=false){const n=el('button',text,primary?'primary':'');n.type='button';n.onclick=fn;return n;}
function shell(title:string){root.replaceChildren();const head=el('header');head.append(el('h1','SAC Campaign Builder'),el('span',`Standalone · Bump campaigns · ${VERSION}`));root.append(head,el('h2',title));}
function status(text:string){let n=document.getElementById('status');if(!n){n=el('div','','notice');n.id='status';root.append(n);}n.textContent=text;}
function input(label:string,value:string,onChange:(s:string)=>void,type='text'){const wrap=el('label',label),n=el('input');n.type=type;n.value=value;n.oninput=()=>onChange(n.value);wrap.append(n);return wrap;}
function options(label:string,items:{value:string;label:string}[],selected:string,onChange:(s:string)=>void){const wrap=el('label',label),s=el('select');for(const item of items){const o=el('option',item.label);o.value=item.value;o.selected=item.value===selected;s.append(o);}s.onchange=()=>onChange(s.value);wrap.append(s);return wrap;}
function load(){try{draft=readDraft(raw);review();}catch(e){status(String(e));}}
function home(){shell('Load a campaign brief');root.append(el('p','Paste a brief directly, or fetch its project description from Wrike. Generation runs locally without a model or server.'));
 const wrike=el('details');wrike.append(el('summary','Wrike API + brief link'));
 wrike.append(input('Wrike project link',link,v=>link=v),button('Fetch brief',()=>{if(pending)return;pending=true;status('Fetching Wrike project…');void fetchProjectBrief(link,token,host).then(b=>{raw=b.body;draft=readDraft(raw);review();}).catch(e=>status(String(e))).finally(()=>pending=false);}),button(hasToken?'Wrike settings · token saved':'Add Wrike API token',settings));
 const paste=el('textarea');paste.rows=14;paste.value=raw;paste.placeholder='Paste the complete campaign brief, including channel and email section headings.';paste.setAttribute('aria-label','Pasted campaign brief');paste.oninput=()=>raw=paste.value;
 // Kept open across a re-render. shell() rebuilds the whole root, so a panel
 // that collapsed itself after a read made a successful read look like nothing.
 const refs=el('details');refs.open=refsOpen;refs.ontoggle=()=>{refsOpen=refs.open;};
 refs.append(el('summary','Reference boards'+(references.length?' · '+refSummary():'')));
 refs.append(el('p','Paste links to published boards to ground this run in real work — crop tightness, offer scale, accent and plate treatment are measured from them. Boards already in this file need no link and no token.'));
 const refBox=el('textarea');refBox.rows=3;refBox.value=refLinks;refBox.placeholder='One Figma board link per line';
 refBox.setAttribute('aria-label','Reference board links');refBox.oninput=()=>refLinks=refBox.value;
 refs.append(refBox,
  button('Read reference boards',()=>{if(pending)return;refsOpen=true;
   const links=refLinks.split(/\n+/).map(s=>s.trim()).filter(Boolean);
   if(!links.length){status('Add at least one board link, or use "Measure boards in this file".');return;}
   // The plugin already carries twelve dissected campaigns. A link to one of
   // them needs no token and no network: the embedded data is authoritative.
   // The probe asks whether a dissection EXISTS for the file. It used to ask
   // findAsset(key,1440,920), which answers a narrower question -- does this
   // campaign carry a hero-desktop -- so a dissection whose socials are its
   // only boards would have been posted off to the REST reader and told a
   // token was needed to read work the plugin already carries.
   const known:ReferenceBoards[]=[],unknown:string[]=[];
   for(const l of links){
    let p;try{p=parseReferenceLink(l);}catch(e){status(String(e instanceof Error?e.message:e));return;}
    const d=dissectedAssets(p.fileKey);
    if(d)known.push({fileKey:p.fileKey,name:d.campaign,boards:[],scanned:0});
    else unknown.push(l);
   }
   for(const g of known){const i=references.findIndex(x=>x.fileKey===g.fileKey);if(i>=0)references[i]=g;else references.push(g);}
   if(!unknown.length){
    // Name the formats, and say which ones will NOT ground. A reference that
    // carries only a hero and three socials cannot translate a GT or an email,
    // and saying nothing made that read as the reference being ignored.
    const detail=known.map(k=>{const d=dissectedAssets(k.fileKey);
     if(!d)return k.name;
     const miss=d.notDissected.length?`; not dissected in this build: ${d.notDissected.join(', ')}`:'';
     return `${d.campaign} carries ${d.types.join(', ')}${miss}`;}).join(' \u2014 ');
    // home() FIRST. shell() calls root.replaceChildren(), which removed the
    // status node the moment after it was written -- so a read that worked
    // left the author with a collapsed panel and no message at all.
    home();
    status(`Using the plugin's own dissections. No token needed. ${detail}. `
     +`Any format not listed will build ungrounded and is reported on the board.`);
    return;}
   if(!figmaToken){
    home();
    status(`${known.length?known.length+' reference(s) recognised. ':''}${unknown.length} link(s) are not dissected in this build — add a Figma token in Settings to read them, or use references the plugin already carries.`);
    return;}
   pending=true;status('Reading '+unknown.length+' undissected reference(s)…');
   void fetchReferenceBoards(unknown,figmaToken)
    .then(g=>{for(const x of g.filter(y=>y.boards.length)){const i=references.findIndex(y=>y.fileKey===x.fileKey);if(i>=0)references[i]=x;else references.push(x);}
     // A group that came back carrying nothing is NAMED. Filtering it away
     // left a reference that grounds nothing looking exactly like one that
     // worked, which is the silence that cost a day of debugging.
     const empty=g.filter(y=>!y.boards.length).map(y=>`${y.name??y.fileKey}: ${y.scanned} frame(s) read, none of them measured as a campaign board at a known output size`);
     home();
     status(`Measured ${g.reduce((n,x)=>n+x.boards.length,0)} board(s) · ${refSummary()}`+(empty.length?' \u2014 '+empty.join(' · '):''));})
    .catch(e=>status(String(e instanceof Error?e.message:e))).finally(()=>pending=false);}),
  button('Measure boards in this file',()=>{if(pending)return;pending=true;status('Measuring this page…');send({type:'measureLocal'});}),
  button(hasFigmaToken?'Figma token saved':'Add Figma access token',settings));
 if(references.length)refs.append(el('p',refSummary(),'notice'),button('Clear references',()=>{references=[];refLinks='';home();}));
 // The brief textarea stays the first textarea on the page; the reference
 // panel follows it, which also reads better -- load the brief, then ground it.
 root.append(wrike,el('h3','Or paste a brief'),paste,button('Read pasted brief',load,true),refs);
 root.append(el('h3','Check the plugin against the published work'),
  el('p','Rebuilds the eight reference boards from their own dissections — no brief, no grounding, no variation. One page per board, to compare against the original side by side.'),
  button('Recreate the 8 reference boards',recreate));
 if(draft)root.append(button('Return to campaign review',review));}

/** Rebuild reference boards verbatim, for review. */
function recreate(){shell('Recreate reference boards');
 root.append(el('p','Each board is rebuilt from the record the plugin already holds: frame size, ground, elements, copy rectangle, cap height, alignment and tone. Photography is drawn as labelled slots, because a dissection records where a photograph sat and how its corners were cut, not which photograph it was.'));
 const chosen=new Set(RECREATE_BOARDS.map(b=>b.fileKey));
 for(const b of RECREATE_BOARDS){
  const row=el('label',b.campaign+'  ('+b.campaignType+')');const box=el('input') as HTMLInputElement;
  box.type='checkbox';box.checked=true;
  box.onchange=()=>{if(box.checked)chosen.add(b.fileKey);else chosen.delete(b.fileKey);};
  row.prepend(box);root.append(row);
 }
 root.append(button('Rebuild selected boards',()=>{
  if(pending)return;
  const keys=RECREATE_BOARDS.filter(b=>chosen.has(b.fileKey)).map(b=>b.fileKey);
  if(!keys.length){status('Choose at least one board.');return;}
  pending=true;status('Rebuilding…');send({type:'recreate',fileKeys:keys});},true),
  button('Back',home));}
function settings(){shell('Settings');let edited:string|undefined,editedFigma:string|undefined;let chosen=host;
 root.append(el('h3','Wrike'),
  el('p','Your token stays in Figma’s local plugin storage. It is sent only to the selected Wrike data center. Leave the field blank to keep an existing token.'),
  input(hasToken?'Replace token (optional)':'API token','',v=>edited=v,'password'),
  options('Data center',WRIKE_HOSTS.map(v=>({value:v,label:v})),host,v=>chosen=v as WrikeHost),
  el('h3','Figma'),
  el('p','A personal access token is needed only to read reference boards from OTHER files. Boards in this file are read directly. The token is stored locally and sent only to api.figma.com.'),
  input(hasFigmaToken?'Replace Figma token (optional)':'Figma personal access token','',v=>editedFigma=v,'password'),
  button('Save',()=>{if(pending)return;pending=true;host=chosen;send({type:'settings',host:chosen,...(edited?{token:edited}:{}),...(editedFigma?{figmaToken:editedFigma}:{})});},true),
  button('Remove stored tokens',()=>{if(pending)return;pending=true;send({type:'settings',host:chosen,token:'',figmaToken:''});}),
  button('Back',home));}
async function readArtwork(file:File):Promise<Artwork>{
 if(!['image/png','image/jpeg'].includes(file.type)||file.size>6_000_000)throw Error('Choose a PNG or JPEG under 6 MB.');
 const data=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(Error('Could not read artwork.'));r.readAsDataURL(file);});
 const size=await new Promise<{width:number;height:number}>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve({width:image.naturalWidth,height:image.naturalHeight});image.onerror=()=>reject(Error('Could not decode artwork.'));image.src=data;});
 return {data,...size,name:file.name};
}
function artworkControls(d:Draft){const box=el('details');box.append(el('summary','Category cutouts, product images and brand artwork'));
 box.append(el('p','Reference brand logos are included. Add PNG/JPEG artwork to replace category photo fallbacks or populate product recommendations. Missing merchandise is listed in the handoff, not printed as “Artwork required” on the creative.'));
 box.append(options('Category treatment',[{value:'Auto',label:'Follow brief; photo fallback until cutouts are supplied'},{value:'Photo bands',label:'Photo bands with offer ribbons'},{value:'Cutout grid',label:'Product cutout grid'}],d.fields.categoryTreatment??'Auto',v=>{d.fields.categoryTreatment=v as 'Auto'|'Photo bands'|'Cutout grid';}));
 let slots:{key:string;label:string}[]=[];try{const p=planCampaign(d);for(const m of p.assets.filter(a=>a.channel==='Email'&&a.viewport==='Desktop').flatMap(a=>a.modules)){
 if(m.kind==='categories')slots.push(...m.items.map(label=>({key:assetKey('category',label),label:'Category · '+label})));
 if(m.kind==='brands')slots.push(...m.items.map(label=>({key:assetKey('brand',label),label:'Brand override · '+label})));
 if(m.kind==='products')slots.push(...[1,2,3,4].map(i=>({key:'product:'+i,label:'Product recommendation '+i})));
 }}catch{}
 for(const {key,label:caption}of new Map(slots.map(s=>[s.key,s])).values()){
 const row=el('div','','notice'),existing=d.fields.artwork?.[key];row.append(el('b',caption));
 if(existing){const img=el('img');img.src=existing.data;img.alt=caption;img.style.cssText='display:block;max-width:160px;max-height:100px;object-fit:contain';row.append(img,el('p',existing.name),button('Remove '+caption,()=>{delete d.fields.artwork?.[key];review();}));}
 const file=el('input');file.type='file';file.accept='image/png,image/jpeg';file.setAttribute('aria-label',caption);file.onchange=()=>{const selected=file.files?.[0];if(selected)void readArtwork(selected).then(a=>{d.fields.artwork??={};d.fields.artwork[key]={...existing,...a};review();}).catch(e=>status(String(e)));};row.append(file);
 if(key.startsWith('product:')&&existing)for(const [field,title]of [['productName','Product name'],['brand','Brand'],['price','Price display copy']] as const)row.append(input(title,existing[field]??'',v=>existing[field]=v));box.append(row);
 }return box;
}
function review(){if(!draft)return home();const support=campaignSupport(draft.briefText);shell('Review campaign');
 if(support.kind)root.append(el('p',`${support.kind} · ${support.leadsWith==='sale-name'?'sale name leads':'offer leads'}`
  +(support.expectsCode===false?' · no coupon code expected':'')+(support.message?` — ${support.message}`:''),'notice'));
 const d=draft;
 root.append(el('p','Three finished composition families: editorial collage, photo/display offer and orange ticket. Includes desktop/mobile homepage mockups and all requested campaign exports.'));
 const summary=el('div','','notice');
 const summaryText=()=>`${d.fields.name}\nOffer: ${d.fields.offer||'Not found'} · Code: ${d.fields.code||'Not found'}\nDates: ${d.fields.dates||'Not found'}\nCTA: ${d.fields.cta||'Not found'}`;
 summary.textContent=summaryText();root.append(el('p','These values were read from your brief. You do not need to type them again. Edit only if you want to change them.'),summary);
 const fields=el('details');fields.append(el('summary','Edit campaign details (optional)'));
 fields.open=!d.fields.offer||!d.fields.code||!d.fields.dates;
 if(fields.open)root.append(el('p','Some required values were not found. Complete only the missing fields below.','notice'));
 for(const [key,label]of [['name','Campaign name'],['offer','Extra discount'],['code','Coupon code'],['dates','Dates — exact display copy'],['qualifier','Offer qualifier'],['support','Default hero support copy'],['cta','Default CTA']] as const)fields.append(input(label,d.fields[key],v=>{d.fields[key]=v;summary.textContent=summaryText();}));
 root.append(fields);
 const reference=el('label','Keep finished-reference photography'),referenceToggle=el('input');referenceToggle.type='checkbox';referenceToggle.checked=d.fields.referenceImagery!==false;referenceToggle.onchange=()=>{d.fields.referenceImagery=referenceToggle.checked;review();};reference.prepend(referenceToggle);root.append(reference);
 root.append(options('Image pursuit',PURSUITS.map(v=>({value:v,label:v})),d.fields.pursuit,v=>{d.fields.pursuit=v as Pursuit;d.fields.imageId=matchingImages(d.fields.pursuit)[0]?.id??'';review();}));
 root.append(options('Campaign image',[{value:'',label:'No matching photo / leave unresolved'},...matchingImages(d.fields.pursuit).map(i=>({value:i.id,label:i.label}))],d.fields.imageId,v=>{d.fields.imageId=v;review();}));
 const vary=el('label','Vary matching pursuit images across alternatives'),toggle=el('input');toggle.type='checkbox';toggle.checked=d.fields.varyImages??true;toggle.onchange=()=>{d.fields.varyImages=toggle.checked;review();};vary.prepend(toggle);root.append(vary);
 root.append(el('p','Uncheck reference photography to use the selected gallery photos and focal points. Reference merchandise remains FPO until replaced.','muted'));
 const styles=el('div','','notice');
 const showStyles=()=>{try{const p=planCampaign(d);styles.textContent=p.alternatives.map((name,i)=>name+'\n'+p.exploration[i].description).join('\n\n');}catch{styles.textContent='Complete missing campaign fields to preview style choices.';}};
 root.append(input('Style seed — same seed reproduces the same choices',d.fields.styleSeed??'',v=>{d.fields.styleSeed=v;showStyles();}),button('Shuffle layouts',()=>{d.fields.styleSeed=nextFinishedSeed(d.fields.styleSeed??'0');review();}),styles);showStyles();
 root.append(artworkControls(d));
 root.append(el('p','Requested paid social defaults to all three reference formats; deselect only when a format is out of scope.','muted'));
 const formats=el('fieldset');formats.append(el('legend','Paid social formats (select requested sizes)'));
 for(const [format,size]of [['Square','1080 × 1080'],['Portrait','1080 × 1350'],['Story','1080 × 1920']]){const l=el('label',`${format} · ${size}`),c=el('input');c.type='checkbox';c.checked=d.fields.socialFormats.includes(format);c.onchange=()=>{d.fields.socialFormats=d.fields.socialFormats.filter(f=>f!==format);if(c.checked)d.fields.socialFormats.push(format);};l.prepend(c);formats.append(l);}root.append(formats);
 const copy=el('details');copy.append(el('summary','Edit email and channel copy'));
 const map=readMap(d);
 for(const r of map.filter(r=>r.kind==='copy')){copy.append(input([r.phase,r.placement].join(' · '),d.fields.copy[r.id]??r.expectedText??'',v=>d.fields.copy[r.id]=v));}
 root.append(copy,button('Review output checklist',checklist,true),button('Back to brief',home));}
function readMap(d:Draft){try{return planCampaign({...d,fields:{...d.fields,name:d.fields.name||'Campaign',offer:d.fields.offer||'20%',code:d.fields.code||'CODE',dates:d.fields.dates||'DATES'}}).requirements;}catch{return [];}}
function checklist(){if(!draft)return;try{const plan=planCampaign(draft);shell('Output checklist');root.append(el('p',`${plan.assets.filter(a=>!a.preview).length} exports and ${plan.assets.filter(a=>a.preview).length} context previews × 3 alternatives, plus one campaign checklist and copy handoff.`));
 root.append(el('p',`Style seed: ${plan.styleSeed}. ${plan.alternatives.join(' / ')}`));
 root.append(el('p','Desktop email is 1200px; mobile email/site is 375px. CPLP category tiles are 1440×480 desktop and 375×160 mobile, with a full mobile CPLP preview. Context previews are excluded from export presets. Social dimensions follow your selected formats. Review final crops and typography before export.','muted'));
 const list=el('ul');for(const a of plan.assets){const li=el('li',`${a.preview?'Context preview':a.channel} / ${a.placement}${a.category?' / '+a.category:''} / ${a.phase} / ${a.viewport??''}${a.modules.length?' · '+a.modules.length+' modules':''}${a.unresolved.length?' — inputs required':''}`);list.append(li);}root.append(list);
 const notes=[...new Set([...plan.issues,...plan.inputs,...plan.assets.flatMap(a=>a.unresolved)])];if(notes.length){const box=el('div','','notice');box.append(el('h3','Unresolved inputs / review notes'));const ul=el('ul');for(const t of notes)ul.append(el('li',t));box.append(ul);root.append(box);}
 if(plan.blockingIssues.length){const box=el('div','','notice');box.append(el('h3','Build blocked — unmapped outputs'),el('p',plan.blockingIssues.join('\n')));root.append(box);}
 if(references.length)root.append(el('p','Grounded in '+refSummary(),'notice'));
 root.append(button('Check library and fonts',()=>run('preflight')),button('Build three alternatives',()=>run('generate'),true),button('Back to editable fields',review));
 }catch(e){status(e instanceof Error?e.message:String(e));}}
function run(type:'preflight'|'generate'){if(pending||!draft)return;try{assertBuildable(planCampaign(draft));pending=true;for(const b of root.querySelectorAll('button'))b.disabled=true;status('Checking library and fonts…');send(type==='generate'?{type,draft,...(references.length?{references}:{})}:{type,draft});}catch(e){status(String(e));}}
/** Measures the mean luminance and the luminance spread of each requested
 *  region of a rendered frame.
 *
 *  This lives in the UI thread because the main thread has no canvas and so
 *  cannot decode a PNG. The main thread exports the frame with its type hidden
 *  and we report what is actually behind the copy, which is the only way to
 *  judge contrast over a photograph -- comparing against the flat surface
 *  colour says nothing about the pixels the type sits on.
 */
async function sampleFrame(id:string,png:Uint8Array,boxes:SampleBox[]){
 const results:SampleResult[]=[];
 try{
  const bytes=png instanceof Uint8Array?png:new Uint8Array(Object.values(png as object) as number[]);
  const bitmap=await createImageBitmap(new Blob([bytes as BlobPart],{type:'image/png'}));
  const canvas=document.createElement('canvas');
  canvas.width=bitmap.width;canvas.height=bitmap.height;
  const ctx=canvas.getContext('2d');
  if(ctx){
   ctx.drawImage(bitmap,0,0);
   // sRGB companding comes from shared/measure.ts; this was the third copy.
   for(const b of boxes){
    const x=Math.max(0,Math.min(bitmap.width-1,Math.round(b.x*bitmap.width)));
    const y=Math.max(0,Math.min(bitmap.height-1,Math.round(b.y*bitmap.height)));
    const w=Math.max(1,Math.min(bitmap.width-x,Math.round(b.w*bitmap.width)));
    const h=Math.max(1,Math.min(bitmap.height-y,Math.round(b.h*bitmap.height)));
    const d=ctx.getImageData(x,y,w,h).data;
    let sum=0,sumSq=0,n=0;
    for(let i=0;i<d.length;i+=4){
     const L=lum(hex({r:d[i]/255,g:d[i+1]/255,b:d[i+2]/255}));
     sum+=L;sumSq+=L*L;n++;
    }
    const mean=n?sum/n:0;
    results.push({id:b.id,luminance:mean,sigma:n?Math.sqrt(Math.max(0,sumSq/n-mean*mean)):0});
   }
  }
  bitmap.close?.();
 }catch{/* an unmeasurable frame reports nothing; the build still finishes */}
 // Always answer, even with nothing, so the build is never left waiting.
 send({type:'sampled',id,results});
}
window.onmessage=(event:MessageEvent)=>{const msg=event.data?.pluginMessage as MainToUi|undefined;if(!msg)return;
 if(msg.type==='sample'){void sampleFrame(msg.id,msg.png,msg.boxes);return;}
 switch(msg.type){case 'init':hasToken=msg.hasToken;hasFigmaToken=msg.hasFigmaToken;host=WRIKE_HOSTS.includes(msg.host as WrikeHost)?msg.host as WrikeHost:'www.wrike.com';home();break;
 case 'references':{pending=false;refsOpen=true;const found=msg.groups.filter(g=>g.boards.length);
  // Merge, never replace: measuring this page must not discard links already read.
  for(const g of found){const i=references.findIndex(x=>x.fileKey===g.fileKey);if(i>=0)references[i]=g;else references.push(g);}
  home();
  status(found.length
   ?`Measured ${found.reduce((n,x)=>n+x.boards.length,0)} board(s) in this file. ${references.reduce((n,x)=>n+x.boards.length,0)} board(s) in total.`
   :`No campaign boards found on this page — boards must be at a known output size and carry display type.${references.length?' Your '+references.length+' linked reference(s) are still loaded.':''}`);
  break;}
 case 'token':token=msg.token;hasToken=!!token;figmaToken=msg.figmaToken;hasFigmaToken=!!figmaToken;break;
 case 'saved':pending=false;hasToken=msg.hasToken;hasFigmaToken=msg.hasFigmaToken;home();status('Settings saved.');break;
 case 'error':pending=false;for(const b of root.querySelectorAll('button'))b.disabled=false;status(msg.message);break;
 case 'progress':status(msg.message);break;
 case 'preflight':pending=false;for(const b of root.querySelectorAll('button'))b.disabled=false;status('Components and required fonts are available. No artwork created.'+(msg.plan?.issues?.filter(i=>/Brush-photo/.test(i)).length?'\n'+msg.plan.issues.filter(i=>/Brush-photo/.test(i)).join('\n'):''));break;
 case 'recreated':{pending=false;shell('Reference boards rebuilt');
  root.append(el('p','Each page is named RECREATED · <campaign>. Open it beside the original board and compare.'));
  for(const b of msg.boards){
   root.append(button(`${b.campaign} — ${b.built} of ${b.requested} deliverables rebuilt (${b.totalAssets} assets on the board)`,()=>send({type:'focus',nodeId:b.pageId})));
   if(b.notes.length){const d=el('details');d.append(el('summary',`${b.notes.length} note(s) — what could not be put back`));
    for(const n of b.notes)d.append(el('p',n,'notice'));root.append(d);}
  }
  root.append(button('Back',home));break;}
 case 'result':{pending=false;shell(msg.report.status==='partial'?'Build interrupted — artwork retained':'Campaign drafts created');root.append(el('p',msg.report.status==='partial'?`${msg.report.created.length} completed frames; ${msg.report.incomplete?.length??0} partial frame(s) retained. Generation did not finish.`:`${msg.report.created.length} frames on the new campaign page. Visual review is still required.`));if(msg.report.sections?.length){root.append(el('h3','Jump to a section'));for(const section of msg.report.sections)root.append(button(section.name,()=>send({type:'focus',nodeId:section.nodeId})));}for(const warning of [...new Set([...msg.report.warnings,...msg.report.unresolved])])root.append(el('p',warning,'notice'));const list=el('details');list.append(el('summary','Find generated frames'));for(const a of [...msg.report.created,...(msg.report.incomplete??[]).map(a=>({...a,name:'INCOMPLETE · '+a.name}))])list.append(button(a.name,()=>send({type:'focus',nodeId:a.nodeId})));root.append(list,button('Back to campaign',review));break;}
 }};
send({type:'ready'});
