import {part,type Part} from '../library/parts';
import {apply,resolveMaster} from '../library/render';
import type {StyleSpec} from '../campaign/variation';
export const imageHashes=new Map<string,string>();
export const C={cream:'#F5EBDF',orange:'#F14222',blue:'#31385C',green:'#79AC41',ink:'#101010',white:'#FFFFFF'};
export const rgb=(s:string)=>({r:parseInt(s.slice(1,3),16)/255,g:parseInt(s.slice(3,5),16)/255,b:parseInt(s.slice(5,7),16)/255});
export const colorVariables=new Map<string,Variable>();
export const paint=(s:string):SolidPaint=>{const p:SolidPaint={type:'SOLID',color:rgb(s)},v=colorVariables.get(s.toUpperCase());return v?figma.variables.setBoundVariableForPaint(p,'color',v):p;};
/**
 * Tone is a variable mode on the SAC v1 · Tone collection, not a component variant. Setting it
 * on an ancestor recolours every tone-bound descendant, so one component covers all four tones.
 */
export const tone={collection:null as VariableCollection|null,modes:new Map<string,string>()};
export function setTone(node:SceneNode,name:'Ink'|'Cream'|'Orange'|'Green'){
 const modeId=tone.modes.get(name);
 if(tone.collection&&modeId)node.setExplicitVariableModeForCollection(tone.collection,modeId);
 return node;
}
/** Relative luminance / WCAG ratio over the SAC palette. */
const lin=(c:number)=>{const v=c/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};
const lum=(hex:string)=>{const n=parseInt(hex.slice(1),16);return .2126*lin(n>>16&255)+.7152*lin(n>>8&255)+.0722*lin(n&255);};
export const contrast=(a:string,b:string)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
export type ToneName='Ink'|'Cream'|'Orange'|'Green';
export const TONE_HEX:Record<ToneName,string>={Ink:C.ink,Cream:C.cream,Orange:C.orange,Green:C.green};
/** Tones that stay visible on `surface`. A mark painted its own backdrop is not a mark. */
export function legibleTones(surface:string,min=3,from:readonly ToneName[]=['Ink','Cream','Orange','Green']){
 const ok=from.filter(t=>contrast(TONE_HEX[t],surface)>=min);
 return ok.length?ok:['Ink' as ToneName];
}
export const P=(family:string,props:Record<string,string|boolean>={},children:Record<string,Part>={})=>part('SC/v1/'+family,props,children);
export function frame(parent:PageNode|SectionNode|FrameNode,name:string,w:number,h:number,auto=false){const n=figma.createFrame();parent.appendChild(n);n.name=name;n.resize(w,Math.max(1,h));n.fills=[paint(C.cream)];n.clipsContent=false;
 if(auto){n.layoutMode='VERTICAL';n.primaryAxisSizingMode='AUTO';n.counterAxisSizingMode='FIXED';n.itemSpacing=0;}return n;
}
export function stack(parent:FrameNode,name:string,w:number,gap=16,pad=0){const n=frame(parent,name,w,1,true);n.fills=[];n.itemSpacing=gap;n.paddingLeft=n.paddingRight=n.paddingTop=n.paddingBottom=pad;return n;}
export function label(parent:FrameNode,name:string,value:string,w:number,size:number,weight='Regular',color=C.ink,align:'LEFT'|'CENTER'|'RIGHT'='LEFT'){
 const n=figma.createText();parent.appendChild(n);n.name=name;n.fontName={family:'Quiet Sans',style:weight};n.fontSize=size;n.lineHeight={unit:'PERCENT',value:115};n.fills=[paint(color)];n.characters=value;n.resize(w,1);n.textAutoResize='HEIGHT';n.textAlignHorizontal=align;return n;
}
export function rect(parent:FrameNode,name:string,x:number,y:number,w:number,h:number,fill=C.cream){const n=figma.createRectangle();parent.appendChild(n);n.name=name;n.resize(w,h);n.x=x;n.y=y;n.fills=[paint(fill)];return n;}
export async function instance(parent:FrameNode,p:Part,x:number,y:number,w:number,h:number,center=false){const n=(await resolveMaster(p)).createInstance();parent.appendChild(n);await apply(n,p);n.name=p.family.split('/').slice(2).join('/')+' / '+String(p.props.Text??p.props.Label??'');const scale=Math.min(w/n.width,h/n.height);n.rescale(scale);n.x=x+(center?(w-n.width)/2:0);n.y=y+(center?(h-n.height)/2:0);return n;}
export async function mark(parent:FrameNode,s:StyleSpec,x:number,y:number,w:number,h:number,family:string,target:string,color:string=s.accent){const n=await instance(parent,P(family),x,y,w,h,true);setTone(n,color==='Green'?'Green':'Orange');n.name=family+' / '+target;return n;}
export function texture(parent:FrameNode,w:number,h:number){let d='';for(let row=0;row<22;row++)for(let col=0;col<42;col++){const x=(col+.5+(row%2)*.3)*w/43,y=(row+.5)*h/23,r=(.5+((row*19+col*7)%7)/7)*Math.min(w/600,h/180);const k=r*.55228475;d+=`M ${x-r} ${y} C ${x-r} ${y-k} ${x-k} ${y-r} ${x} ${y-r} C ${x+k} ${y-r} ${x+r} ${y-k} ${x+r} ${y} C ${x+r} ${y+k} ${x+k} ${y+r} ${x} ${y+r} C ${x-k} ${y+r} ${x-r} ${y+k} ${x-r} ${y} Z `;}
 const n=figma.createVector();parent.appendChild(n);n.name='Halftone / background texture';n.vectorPaths=[{windingRule:'NONZERO',data:d}];n.strokes=[];n.fills=[paint(C.ink)];n.opacity=.09;return n;
}
export function getHash(id:string,data:string){if(!imageHashes.has(id))imageHashes.set(id,figma.createImage(figma.base64Decode(data.replace(/^data:[^,]+,/,''))).hash);return imageHashes.get(id)!;}
