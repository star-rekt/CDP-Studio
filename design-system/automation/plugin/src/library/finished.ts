import {FINISHED_SOURCES,FINISHED_KEYS,FINISHED_PAGE,type FinishedSource} from './finished-contract';
import {loadFonts} from './render';
import {errorMessage} from '../shared/errors';
type Source=FrameNode|GroupNode|RectangleNode;
export type FinishedPack={page:PageNode|null;masters:Map<string,ComponentNode>;sources:Map<string,Source>;paths:Map<string,Record<string,number[][]>>;warnings:string[];imageSizes?:Map<string,Promise<{width:number;height:number}|null>>};
const name=(key:string)=>'SC/v2/Finished/'+key;
const roleName=(role:string,i:number)=>`Slot / ${role} / ${i}`;
export function pathTo(root:BaseNode,id:string,path:number[]=[]):number[]|null{
 if(root.id===id)return path;
 if('children'in root)for(const [i,n]of (root as ChildrenMixin).children.entries()){const found=pathTo(n,id,[...path,i]);if(found)return found;}
 return null;
}
function at(root:SceneNode,path:number[]):SceneNode{let n=root;for(const i of path){if(!('children'in n)||!n.children[i])throw Error('Reference structure changed at '+path.join('/'));n=n.children[i];}return n;}
export function roles(root:FrameNode|ComponentNode,role:string):SceneNode[]{return root.findAll(n=>n.name.startsWith('Slot / '+role+' / '));}
export function oneRole(root:FrameNode|ComponentNode,role:string):SceneNode{const all=roles(root,role);if(all.length!==1)throw Error(`Reference slot ${role}: expected one, got ${all.length}`);return all[0];}
function validateRoles(root:FrameNode|ComponentNode,def:FinishedSource){for(const [role,ids]of Object.entries(def.roles??{}))if(roles(root,role).length!==ids.length)throw Error('Finished master slot mismatch: '+role);}
export async function prepareFinishedPack(keys=Object.keys(FINISHED_SOURCES)):Promise<FinishedPack>{
 const existing=figma.root.children.filter(p=>p.name===FINISHED_PAGE);if(existing.length>1)throw Error('Multiple finished composition libraries found. Resolve the duplicate before generating.');
 const pack:FinishedPack={page:existing[0]??null,masters:new Map(),sources:new Map(),paths:new Map(),warnings:[]};
 if(pack.page){await pack.page.loadAsync();for(const key of keys){const m=pack.page.children.filter(n=>n.type==='COMPONENT'&&n.name===name(key));if(m.length===0&&key==='Category/BrushPhoto'){pack.warnings.push('Brush-photo card is not installed; paired category cards will be used.');continue;}if(m.length!==1)throw Error('Finished composition library is incomplete: '+key);const master=m[0] as ComponentNode;validateRoles(master,FINISHED_SOURCES[key]);try{await loadFonts(master);}catch(e){if(key==='Category/BrushPhoto'){pack.warnings.push('Brush-photo card unavailable; paired category cards will be used. '+errorMessage(e));continue;}throw Error('Finished master '+key+': '+errorMessage(e));}pack.masters.set(key,master);}return pack;}
 // No local library page: import the published masters instead. This is the path taken in
 // any file subscribed to the SAC library, where the source artwork does not exist.
 let fromLibrary=0;
 for(const key of keys){
  const published=FINISHED_KEYS[key];if(!published)continue;
  try{
   const master=await figma.importComponentByKeyAsync(published);
   validateRoles(master,FINISHED_SOURCES[key]);await loadFonts(master);
   pack.masters.set(key,master);fromLibrary++;
  }catch(e){
   if(key==='Category/BrushPhoto'){pack.warnings.push('Brush-photo card unavailable; paired category cards will be used. '+errorMessage(e));continue;}
  }
 }
 if(fromLibrary){
  if(fromLibrary<keys.filter(k=>FINISHED_KEYS[k]).length)
   pack.warnings.push(`Imported ${fromLibrary} finished masters from the library; some were unavailable.`);
  return pack;
 }
 for(const key of keys){const def=FINISHED_SOURCES[key];if(!def)throw Error('Unknown finished recipe '+key);const n=await figma.getNodeByIdAsync(def.id);
  if(!n||n.type!==def.type)throw Error(`Missing finished reference ${key} (${def.id}). Keep Blake- Examples in this file for the first library installation.`);
  const source=n as Source,paths:Record<string,number[][]>={};
  for(const [role,ids]of Object.entries(def.roles??{}))paths[role]=ids.map(id=>{const p=pathTo(source,id);if(!p)throw Error('Missing reference slot '+key+'/'+role);return p;});
  if(source.type!=='RECTANGLE')try{await loadFonts(source);}catch(e){if(key==='Category/BrushPhoto'){pack.warnings.push('Brush-photo card unavailable; paired category cards will be used. '+errorMessage(e));continue;}throw Error('Finished reference '+key+' ('+def.id+'): '+errorMessage(e));}
  pack.sources.set(key,source);pack.paths.set(key,paths);
 }
 return pack;
}
function detachChildren(root:SceneNode){if(!('children'in root))return;for(const c of [...root.children])detachChildren(c.type==='INSTANCE'?c.detachInstance():c);}
/** Fonts and original geometry are preserved; only semantic targets get new names. */
export async function installFinishedPack(pack:FinishedPack,pageName=FINISHED_PAGE){
 if(pack.page||pack.masters.size)return pack;
 const page=figma.createPage();page.name=pageName;pack.page=page;
 try{let x=0,y=0,row=0;
  for(const [key,source]of pack.sources){const def=FINISHED_SOURCES[key],copy=source.clone();page.appendChild(copy);
   for(const [role,paths]of Object.entries(pack.paths.get(key)??{}))paths.forEach((path,i)=>{at(copy,path).name=roleName(role,i);});
   detachChildren(copy);
   let f:FrameNode;
   if(copy.type==='FRAME')f=copy;else{f=figma.createFrame();page.appendChild(f);f.fills=[];f.resize(Math.max(1,copy.width),Math.max(1,copy.height));f.appendChild(copy);copy.x=0;copy.y=0;f.clipsContent=false;}
   if(def.paintOnly){for(const c of [...f.children])c.remove();}
   // The reference eyebrow has a huge invisible width; constrain it to the offer column
   // before exposing the copy as a reusable standalone lockup.
   if(key==='Copy/Collage'){const t=oneRole(f,'urgency') as TextNode,t2=oneRole(f,'offer') as TextNode;t.resize(t2.width,t.height);f.resize(Math.max(t2.width,oneRole(f,'coupon').width)+12,f.height);}
   const master=figma.createComponentFromNode(f);master.name=name(key);master.description=`Extracted from Blake- Examples ${def.id}. Preserve native typography, texture and crop relationships. Editable roles: ${Object.keys(def.roles??{}).join(', ')||'reference artwork'}. Historical values and merchandise are examples, not campaign approval.`;
   for(const [role]of Object.entries(def.roles??{}))for(const [i,n]of roles(master,role).entries())if(n.type==='TEXT'){
    const property=master.addComponentProperty(role+(i?' '+(i+1):''),'TEXT',n.characters);n.componentPropertyReferences={...n.componentPropertyReferences,characters:property};
   }
   validateRoles(master,def);pack.masters.set(key,master);
   if(x+master.width>4000){x=0;y+=row+120;row=0;}master.x=x;master.y=y;x+=master.width+100;row=Math.max(row,master.height);
  }
  return pack;
 }catch(e){page.name=pageName+' / INSTALL INCOMPLETE';throw Error('Finished library installation stopped; retained for inspection. '+String(e));}
}
export function finishedInstance(pack:FinishedPack,parent:FrameNode,key:string){const master=pack.masters.get(key);if(!master)throw Error('Missing finished master '+key);const n=master.createInstance();parent.appendChild(n);const copy=n.detachInstance();copy.name='Finished / '+key;copy.setSharedPluginData('sacCampaign','finishedMaster',master.id);return copy;}
/** Restore font runs after editing mixed-weight coupon/offer strings. No blanket font swap. */
export function setReferenceText(node:TextNode,value:string){
 const font=node.characters.length?node.getRangeFontName(0,1):node.fontName;
 const last=node.characters.length?node.getRangeFontName(node.characters.length-1,node.characters.length):font;
 const width=node.width,height=node.height,size=typeof node.fontSize==='number'?node.fontSize:node.getRangeFontSize(0,1);
 node.characters=value;
 if(font!==figma.mixed)node.fontName=font;
 if(value.startsWith('CODE ')&&last!==figma.mixed&&value.length>5)node.setRangeFontName(5,value.length,last);
 node.resize(width,Math.max(1,height));node.textAutoResize='HEIGHT';
 if(typeof size==='number')for(let i=0;i<12&&node.height>height*1.35&&Number(node.fontSize)>size*.65;i++)node.fontSize=Number(node.fontSize)*.94;
}
export function bindCopy(root:FrameNode,values:Record<string,string|false>){for(const [role,value]of Object.entries(values))for(const node of roles(root,role)){
 if(value===false){node.visible=false;continue;}if(node.type!=='TEXT')throw Error('Expected text binding for '+role);node.visible=true;setReferenceText(node,value);
}}
