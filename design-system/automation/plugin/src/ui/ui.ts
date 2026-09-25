import {campaignSupport} from '../campaign/support';
import {finishedChoice,nextFinishedSeed} from '../campaign/finished-layout';
import {VERSION} from '../shared/version';
import './ui.css';
import {readDraft,planCampaign,assertBuildable,matchingImages,PURSUITS,type Draft,type Pursuit} from '../campaign/planner';
import {assetKey,type Artwork} from '../campaign/media';
import gallery from '../config/gallery.json';
import {fetchProjectBrief,WRIKE_HOSTS,type WrikeHost} from '../integrations/wrike';
import type {MainToUi,UiToMain} from '../shared/messages';
const root=document.getElementById('app')!;
let token='',host:WrikeHost='www.wrike.com',hasToken=false,draft:Draft|undefined,raw='',link='',pending=false;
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
 root.append(wrike,el('h3','Or paste a brief'),paste,button('Read pasted brief',load,true));if(draft)root.append(button('Return to campaign review',review));}
function settings(){shell('Wrike settings');let edited:string|undefined;let chosen=host;
 root.append(el('p','Your token stays in Figma’s local plugin storage. It is sent only to the selected Wrike data center. Leave the field blank to keep an existing token.'),input(hasToken?'Replace token (optional)':'API token','',v=>edited=v,'password'),options('Data center',WRIKE_HOSTS.map(v=>({value:v,label:v})),host,v=>chosen=v as WrikeHost),button('Save',()=>{if(pending)return;pending=true;host=chosen;send({type:'settings',host:chosen,...(edited?{token:edited}:{})});},true),button('Remove stored token',()=>{if(pending)return;pending=true;send({type:'settings',host:chosen,token:''});}),button('Back',home));}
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
function focalControls(d:Draft){const id=d.fields.imageId;if(!id)return;const box=el('details');box.append(el('summary','Adjust image focal point'));
 const initial=d.fields.focalPoints?.[id]??gallery.images.find(i=>i.id===id)?.focalPoint??{x:.5,y:.5};const point={...initial};
 const preview=el('img');preview.id='focal-preview';preview.alt='Selected gallery image';preview.style.cssText='display:block;width:100%;max-height:280px;object-fit:contain';box.append(preview,el('p','Click the subject to keep that point inside aspect-correct crops. This does not infer a subject boundary.'));
 const coords=el('p',`Focal point: ${Math.round(point.x*100)}%, ${Math.round(point.y*100)}%`);box.append(coords);
 preview.onclick=e=>{const rect=preview.getBoundingClientRect();const renderedRatio=preview.naturalWidth/preview.naturalHeight;const rw=Math.min(rect.width,rect.height*renderedRatio),rh=rw/renderedRatio;point.x=Math.max(0,Math.min(1,(e.clientX-rect.left-(rect.width-rw)/2)/rw));point.y=Math.max(0,Math.min(1,(e.clientY-rect.top-(rect.height-rh)/2)/rh));d.fields.focalPoints??={};d.fields.focalPoints[id]={...point};coords.textContent=`Focal point: ${Math.round(point.x*100)}%, ${Math.round(point.y*100)}%`;};
 send({type:'image-preview',imageId:id});return box;
}
function review(){if(!draft)return home();const support=campaignSupport(draft.briefText);if(!support.supported){shell('Campaign type not yet supported');root.append(el('p',support.message,'notice'),el('p',`${draft.fields.name} · ${draft.fields.offer} · ${draft.fields.dates}`),el('p','Your brief is retained. Editing missing fields will not enable this promotion type. The primary offer, checkout rules and any separate campaigns need their own supported mappings.'),button('Back to brief',home));return;}shell('Review campaign');const d=draft;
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
 const showStyles=()=>{try{const p=planCampaign(d);styles.textContent=p.alternatives.map((name,i)=>name+'\n'+finishedChoice(p.styleSeed,i).description).join('\n\n');}catch{styles.textContent='Complete missing campaign fields to preview style choices.';}};
 root.append(input('Style seed — same seed reproduces the same choices',d.fields.styleSeed??'',v=>{d.fields.styleSeed=v;showStyles();}),button('Shuffle layouts',()=>{d.fields.styleSeed=nextFinishedSeed(d.fields.styleSeed??'0');review();}),styles);showStyles();
 const focal=focalControls(d);if(focal)root.append(focal);root.append(artworkControls(d));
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
 root.append(button('Check library and fonts',()=>run('preflight')),button('Build three alternatives',()=>run('generate'),true),button('Back to editable fields',review));
 }catch(e){status(e instanceof Error?e.message:String(e));}}
function run(type:'preflight'|'generate'){if(pending||!draft)return;try{assertBuildable(planCampaign(draft));pending=true;for(const b of root.querySelectorAll('button'))b.disabled=true;status('Checking library and fonts…');send({type,draft});}catch(e){status(String(e));}}
window.onmessage=(event:MessageEvent)=>{const msg=event.data?.pluginMessage as MainToUi|undefined;if(!msg)return;
 switch(msg.type){case 'image-preview':{const img=document.getElementById('focal-preview') as HTMLImageElement|null;if(img&&draft?.fields.imageId===msg.imageId)img.src=msg.data;break;}case 'init':hasToken=msg.hasToken;host=WRIKE_HOSTS.includes(msg.host as WrikeHost)?msg.host as WrikeHost:'www.wrike.com';home();break;
 case 'token':token=msg.token;hasToken=!!token;break;
 case 'saved':pending=false;hasToken=msg.hasToken;home();status('Wrike settings saved.');break;
 case 'error':pending=false;for(const b of root.querySelectorAll('button'))b.disabled=false;status(msg.message);break;
 case 'progress':status(msg.message);break;
 case 'preflight':pending=false;for(const b of root.querySelectorAll('button'))b.disabled=false;status('Components and required fonts are available. No artwork created.'+(msg.plan?.issues?.filter(i=>/Brush-photo/.test(i)).length?'\n'+msg.plan.issues.filter(i=>/Brush-photo/.test(i)).join('\n'):''));break;
 case 'result':{pending=false;shell(msg.report.status==='partial'?'Build interrupted — artwork retained':'Campaign drafts created');root.append(el('p',msg.report.status==='partial'?`${msg.report.created.length} completed frames; ${msg.report.incomplete?.length??0} partial frame(s) retained. Generation did not finish.`:`${msg.report.created.length} frames on the new campaign page. Visual review is still required.`));if(msg.report.sections?.length){root.append(el('h3','Jump to a section'));for(const section of msg.report.sections)root.append(button(section.name,()=>send({type:'focus',nodeId:section.nodeId})));}for(const warning of [...new Set([...msg.report.warnings,...msg.report.unresolved])])root.append(el('p',warning,'notice'));const list=el('details');list.append(el('summary','Find generated frames'));for(const a of [...msg.report.created,...(msg.report.incomplete??[]).map(a=>({...a,name:'INCOMPLETE · '+a.name}))])list.append(button(a.name,()=>send({type:'focus',nodeId:a.nodeId})));root.append(list,button('Back to campaign',review));break;}
 }};
send({type:'ready'});
