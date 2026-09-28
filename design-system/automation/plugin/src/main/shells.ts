import {loadFonts} from '../library/render';
import {SOURCES,SHELL_PAGE,SHELL_SLOTS,shellName,slotName,exactSlot,type SourceKey,type ShellKind,SHELL_KEYS} from '../library/shell-contract';
import {C,paint,frame,stack,label} from './canvas';

type SourceNode=FrameNode|GroupNode|InstanceNode;
type Prepared={page:PageNode|null;masters:Map<string,ComponentNode>;sources:Map<SourceKey,SourceNode>};
const partName=(key:string)=>'SC/v1/Shell/Part/'+key;
const shellSpecs:readonly [ShellKind,number][]=[['Home',375],['CPLP',375],['PLP',375],['PDP',375],['Email',375],['Email',1200]];
const partKeys=['Device','Status','ProductCard','ProductDetails','Filters','EmailHeader375','EmailHeader1200','EmailFooter375','EmailFooter1200','EmailBanner375','EmailBanner1200','Product1','Product2','Product3','Product4'];
export function slot(root:FrameNode|ComponentNode,name:string):FrameNode{
 const node=exactSlot(root.findAll(n=>n.name===slotName(name)),name);
 if(node.type!=='FRAME')throw Error('Shell slot must be an editable frame: '+name);
 return node;
}
function requiredText(root:FrameNode|ComponentNode,name:string){
 const nodes=root.findAllWithCriteria({types:['TEXT']}).filter(t=>t.name===name);
 if(nodes.length!==1)throw Error('Expected one template text: '+name);
 return nodes[0];
}
/** This is deliberately read-only. Missing native sources/fonts fail before page creation. */
export async function prepareShells():Promise<Prepared>{
 const page=figma.root.children.find(p=>p.name===SHELL_PAGE)??null,masters=new Map<string,ComponentNode>(),sources=new Map<SourceKey,SourceNode>();
 if(page){
  await page.loadAsync();
  const expected=[...partKeys.map(partName),...shellSpecs.map(([kind,w])=>shellName(kind,w))];
  for(const name of expected){const found=page.children.filter(n=>n.type==='COMPONENT'&&n.name===name);if(found.length!==1)throw Error('Shell library incomplete: '+name+'. Preserve this page and repair the missing master.');masters.set(name,found[0] as ComponentNode);}
  for(const [kind,w]of shellSpecs)for(const name of SHELL_SLOTS[kind])slot(masters.get(shellName(kind,w))!,name);
  slot(masters.get(partName('ProductCard'))!,'campaign.badge');slot(masters.get(partName('ProductDetails'))!,'campaign.badge');
  for(const m of masters.values())await loadFonts(m);
  return {page,masters,sources};
 }
 // No local shell page: import the published masters. This is the path in any subscribed
 // file, where the Planogram reference artwork does not exist.
 const expectedNames=[...partKeys.map(partName),...shellSpecs.map(([kind,w])=>shellName(kind,w))];
 let fromLibrary=0;
 for(const name of expectedNames){
  const published=SHELL_KEYS[name];if(!published)continue;
  try{masters.set(name,await figma.importComponentByKeyAsync(published));fromLibrary++;}catch{}
 }
 if(fromLibrary===expectedNames.length){
  for(const [kind,w]of shellSpecs)for(const name of SHELL_SLOTS[kind])slot(masters.get(shellName(kind,w))!,name);
  slot(masters.get(partName('ProductCard'))!,'campaign.badge');slot(masters.get(partName('ProductDetails'))!,'campaign.badge');
  for(const m2 of masters.values())await loadFonts(m2);
  return {page,masters,sources};
 }
 masters.clear();
 for(const [key,ref]of Object.entries(SOURCES)){
  const n=await figma.getNodeByIdAsync(ref.id);
  if(!n||n.type!==ref.type||n.name!==ref.name)throw Error(`Missing shell reference ${key} (${ref.id}). Open Figma_Automation_tests with the supplied Planogram reference page intact for first-time library installation.`);
  sources.set(key as SourceKey,n as SourceNode);
 }
 for(const n of sources.values())await loadFonts(n);
 // Required identities are checked before any cloned artwork or component is created.
 for(const key of ['card','details'] as const){const n=sources.get(key)!;if(n.findAll(c=>c.name==='Promo Badge').length!==1)throw Error('Reference badge slot changed: '+key);}
 if(sources.get('card')!.findAll(n=>n.name==='1:1').length!==1)throw Error('Reference card image slot changed.');
 for(const key of ['product1','product2','product3','product4'] as const){const n=sources.get(key) as FrameNode;if(!Array.isArray(n.fills)||!n.fills.some(p=>p.type==='IMAGE'&&p.imageHash))throw Error('Reference product image is missing: '+key);}
 const banner=sources.get('emailBanner')!;
 if(banner.findAll(n=>n.type==='TEXT'&&n.name==='Headline').length!==1)throw Error('Reference email banner headline is missing or ambiguous.');
 return {page,masters,sources};
}
function detachDescendants(root:FrameNode){
 for(const child of [...root.children]){
  const editable=child.type==='INSTANCE'?child.detachInstance():child;
  if('children'in editable)detachDescendants(editable as FrameNode);
 }
}
function sourceCopy(prepared:Prepared,key:SourceKey,parent:PageNode|FrameNode):SourceNode{
 let n=prepared.sources.get(key)!.clone();parent.appendChild(n);
 if(n.type==='INSTANCE')n=n.detachInstance();
 detachDescendants(n as FrameNode);return n;
}
/** Retain reference geometry. Typography is deliberately adapted to the SAC brand. */
function sacType(root:SourceNode){
 for(const t of root.findAllWithCriteria({types:['TEXT']})){
  const old=t.fontName===figma.mixed?'':t.fontName.style;
  t.fontName={family:'Quiet Sans',style:/bold/i.test(old)?'Bold':'Regular'};
  t.textAutoResize='HEIGHT';
 }
}
function replaceBadge(root:FrameNode){
 const old=root.findAll(n=>n.name==='Promo Badge');if(old.length!==1)throw Error('Reference badge changed during installation.');
 const n=old[0],parent=n.parent as FrameNode,index=parent.children.indexOf(n),s=stack(parent,slotName('campaign.badge'),n.width,0);
 parent.insertChild(index,s);n.remove();return s;
}
function promote(prepared:Prepared,node:FrameNode,name:string,description:string){
 const master=figma.createComponentFromNode(node);master.name=name;master.description=description;
 prepared.masters.set(name,master);return master;
}
function attachPart(prepared:Prepared,parent:FrameNode,key:string){
 const master=prepared.masters.get(partName(key));if(!master)throw Error('Missing shell part '+key);
 const n=master.createInstance();parent.appendChild(n);return n;
}
function editablePart(prepared:Prepared,parent:FrameNode,key:string){return attachPart(prepared,parent,key).detachInstance();}
function namedSlot(parent:FrameNode,name:string){return stack(parent,slotName(name),parent.width,0);}
function normalizeResponsiveHeader(prepared:Prepared,source:FrameNode){
 const n=frame(prepared.page!,'Header mobile',375,96);n.fills=[paint(C.white)];
 const logo=source.children.find(c=>c.type==='VECTOR');if(!logo)throw Error('Reference SAC header logo missing.');
 const copy=logo.clone();n.appendChild(copy);copy.rescale(110/copy.width);copy.x=20;copy.y=10;
 label(n,'Navigation','Men     Women     New Arrivals     Shop All',335,12,'Bold').y=72;
 const nav=n.children[n.children.length-1];nav.x=20;return n;
}
function normalizeResponsiveFooter(prepared:Prepared,source:FrameNode){
 const n=frame(prepared.page!,'Footer mobile',375,1,true);n.fills=[paint('#E9DFD1')];n.paddingLeft=n.paddingRight=24;n.paddingTop=n.paddingBottom=28;n.itemSpacing=18;
 const row=frame(n,'Brand and social links',327,80);row.fills=[];
 const vectors=source.children.filter(c=>c.type==='VECTOR');
 for(let i=0;i<Math.min(3,vectors.length);i++){const v=vectors[i].clone();row.appendChild(v);v.rescale((i===0?145:24)/v.width);v.x=i===0?0:238+(i-1)*42;v.y=i===0?0:28;}
 label(n,'Help links','Talk to a Gearhead · Shop All',327,13,'Bold');
 label(n,'Email preferences','Manage preferences · Unsubscribe',327,12);
 label(n,'Address','2607 South 3200 West, Suite A\nSalt Lake City, UT',327,11);
 label(n,'Copyright','SteepandCheap.com. All rights reserved.',327,11);return n;
}
/** One persistent library, not one new library per campaign/direction. */
export async function installShells(prepared:Prepared){
 // Masters already in hand -- from a local library page or imported from the published
 // library -- means there is nothing to install.
 if(prepared.page||prepared.masters.size)return prepared;
 const page=figma.createPage();page.name=SHELL_PAGE;prepared.page=page;
 try{
  for(const [key,source]of [['Device','device'],['Status','status']] as const){
   const f=frame(page,key,key==='Device'?411:375,key==='Device'?841:50),c=sourceCopy(prepared,source,f);
   f.fills=[];c.rescale(f.width/c.width);c.x=0;c.y=0;
   promote(prepared,f,partName(key),'Native device chrome copied from the supplied shopping reference. No campaign data.');
  }
  for(let i=1;i<=4;i++){
   const f=sourceCopy(prepared,('product'+i) as SourceKey,page) as FrameNode;
   f.name='Product '+i;promote(prepared,f,partName('Product'+i),'FPO reference merchandise. Preview only; replace with approved campaign SKU imagery before export.');
  }
  const card=sourceCopy(prepared,'card',page) as FrameNode;sacType(card);replaceBadge(card);
  for(const c of card.findAll(n=>n.name==='Exclusive'))c.remove();
  requiredText(card,'Brand').name='Slot / merchandise.brand';requiredText(card,'Product').name='Slot / merchandise.name';
  card.rescale(160/card.width);card.primaryAxisSizingMode='AUTO';
  promote(prepared,card,partName('ProductCard'),'Reference product card adapted to SAC. Editable merchandise, price/review context and campaign.badge slot. FPO merchandise is never campaign approval.');
  const details=sourceCopy(prepared,'details',page) as FrameNode;sacType(details);replaceBadge(details);
  for(const c of details.findAll(n=>n.name==='Value Props'))c.remove();
  const brand=requiredText(details,'Brand Title');brand.name='Slot / merchandise.brand';brand.characters='Sample brand';
  const title=requiredText(details,'Product Title');title.name='Slot / merchandise.name';title.characters='Sample product — preview only';
  details.rescale(335/details.width);details.primaryAxisSizingMode='AUTO';
  promote(prepared,details,partName('ProductDetails'),'Reference PDP controls adapted to SAC: reviews, price, swatches, sizes, quantity and cart controls. campaign.badge is editable; merchandise and controls are FPO.');
  const filters=sourceCopy(prepared,'filters',page) as FrameNode;sacType(filters);filters.rescale(375/filters.width);
  promote(prepared,filters,partName('Filters'),'Reference mobile filter and sort controls; context only.');
  const header=sourceCopy(prepared,'emailHeader',page) as FrameNode;sacType(header);
  const footer=sourceCopy(prepared,'emailFooter',page) as FrameNode;sacType(footer);
  for(const t of footer.findAllWithCriteria({types:['TEXT']}))if(t.name==='Copyright')t.characters='SteepandCheap.com. All rights reserved.';
  promote(prepared,normalizeResponsiveHeader(prepared,header),partName('EmailHeader375'),'SAC reference logo with readable mobile navigation. Shared shopping/email header.');
  promote(prepared,normalizeResponsiveFooter(prepared,footer),partName('EmailFooter375'),'Responsive SAC reference footer; native logo/social vectors, editable help and preference links.');
  promote(prepared,header,partName('EmailHeader1200'),'Original SAC email header structure and native vector logo.');
  promote(prepared,footer,partName('EmailFooter1200'),'Original SAC email footer structure, native brand/social vectors, editable legal/help copy.');
  for(const width of [375,1200]){
   const banner=sourceCopy(prepared,'emailBanner',page) as FrameNode;sacType(banner);banner.rescale(width/banner.width);
   const t=requiredText(banner,'Headline');t.name='Slot / campaign.banner-copy';t.characters='Campaign top banner';
   // Mobile is a responsive copy block over the reference texture, not 8px scaled text.
   if(width===375){
    const bg=banner.children.find(n=>'fills'in n&&Array.isArray(n.fills)&&n.fills.some(p=>p.type==='IMAGE'));
    for(const c of [...banner.children])if(c!==bg)c.remove();banner.resize(375,72);
    if(bg&&'resize'in bg){banner.appendChild(bg);bg.resize(375,72);bg.x=0;bg.y=0;}
    const text=label(banner,'Slot / campaign.banner-copy','Campaign top banner',327,19,'ExtraBold',C.ink,'CENTER');text.x=24;text.y=16;
   }
   promote(prepared,banner,partName('EmailBanner'+width),'Reference textured top banner. Campaign text changes; this remains separate from the hero.');
  }
  for(const [kind,width]of shellSpecs){
   const n=frame(page,kind,width,1,true);n.fills=[paint(C.white)];attachPart(prepared,n,'EmailHeader'+width);
   for(const name of SHELL_SLOTS[kind]){
    namedSlot(n,name);
    if(kind==='PLP'&&name==='listing.heading')attachPart(prepared,n,'Filters');
   }
   if(kind==='Email')attachPart(prepared,n,'EmailFooter'+width);
   promote(prepared,n,shellName(kind,width),`SAC ${kind} template. Fixed reference interface parts remain instances; generated copies detach the outer shell to populate named slots and auto-layout freely. Slots: ${SHELL_SLOTS[kind].join(', ')}. Preview merchandise is FPO.`);
  }
  let x=0,y=0,rowH=0;
  for(const m of prepared.masters.values()){if(x+m.width>3400){x=0;y+=rowH+120;rowH=0;}m.x=x;m.y=y;x+=m.width+100;rowH=Math.max(rowH,m.height);}
  return prepared;
 }catch(error){page.name=SHELL_PAGE+' / INSTALL INCOMPLETE';throw Error('Shell installation failed; retained library page for inspection. '+String(error));}
}
export type ShellLibrary=Prepared;
export function openShell(library:ShellLibrary,parent:FrameNode,kind:ShellKind,width:number){
 const master=library.masters.get(shellName(kind,width));if(!master)throw Error('Missing shell master '+kind+'/'+width);
 const instance=master.createInstance();parent.appendChild(instance);const copy=instance.detachInstance();
 copy.name='Template / '+kind+' / editable slots';copy.setPluginData('sac-shell-master',master.id);
 return copy;
}
export function referenceProduct(library:ShellLibrary,parent:FrameNode,index:number,w:number,h:number){
 const n=attachPart(library,parent,'Product'+((index%4)+1));n.rescale(Math.min(w/n.width,h/n.height));n.name='FPO / reference merchandise / replace before export';return n;
}
export function productCard(library:ShellLibrary,parent:FrameNode){return editablePart(library,parent,'ProductCard');}
export function productDetails(library:ShellLibrary,parent:FrameNode){return editablePart(library,parent,'ProductDetails');}
export function productText(root:FrameNode,name:'brand'|'name',value:string){requiredText(root,'Slot / merchandise.'+name).characters=value;}
export function productPrice(root:FrameNode,value?:string){
 const prices=root.findAllWithCriteria({types:['TEXT']}).filter(t=>t.name==='Price'||t.name==='Item Price');
 for(const price of prices)price.characters=value||'Price from feed';
}
export function replaceCardImage(root:FrameNode){
 const targets=root.findAll(n=>n.name==='1:1');if(targets.length!==1)throw Error('Reference card image slot is ambiguous.');
 const old=targets[0],parent=old.parent as FrameNode,index=parent.children.indexOf(old),f=frame(parent,slotName('merchandise.image'),old.width,old.height);
 f.fills=[];parent.insertChild(index,f);old.remove();return f;
}
export function topBanner(library:ShellLibrary,parent:FrameNode,width:number,text:string){
 const n=editablePart(library,parent,'EmailBanner'+width),t=requiredText(n,'Slot / campaign.banner-copy');t.characters=text;
 if(width===375){n.resize(width,Math.max(72,t.height+32));const bg=n.children.find(c=>c!==t&&'fills'in c);if(bg&&'resize'in bg)bg.resize(width,n.height);}
 return n;
}
export function phoneChrome(library:ShellLibrary,parent:FrameNode,content:FrameNode,focusY=0){
 const n=frame(parent,'Phone / 375px viewport / context only',411,841);n.fills=[];
 attachPart(library,n,'Device');
 const viewport=frame(n,'Viewport / scroll to inspect content',375,709);viewport.x=18;viewport.y=64;viewport.clipsContent=true;viewport.fills=[paint(C.white)];viewport.appendChild(content);content.x=0;content.y=-Math.max(0,focusY);viewport.overflowDirection='VERTICAL';
 const status=attachPart(library,n,'Status');status.x=18;status.y=14;
 const browser=frame(n,'Browser / SAC address',375,53);browser.x=18;browser.y=773;browser.fills=[paint('#F4F4F4')];
 const address=label(browser,'Site address','steepandcheap.com',335,13,'Regular',C.ink,'CENTER');address.x=20;address.y=17;
 return n;
}
