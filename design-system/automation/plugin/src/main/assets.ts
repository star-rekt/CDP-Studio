import type {Plan} from '../campaign/planner';
import type {StyleSpec} from '../campaign/variation';
import {resolveMaster} from '../library/render';
import {resolveImagePaint} from '../library/images';
import {assetKey,brandKey,focalCrop,steppedWindow,type Artwork} from '../campaign/media';
import gallery from '../config/gallery.json';
import brands from '../config/brand-artwork.json';
import bytes from '../config/image-bytes.json';
import {C,rgb,P,frame,label,rect,instance,mark,getHash} from './canvas';
export async function photo(parent:FrameNode,plan:Plan,id:string,x:number,y:number,w:number,h:number,shape:'Rounded'|'Stepped'='Rounded',style?:StyleSpec){
 if(!id)return;const meta=gallery.images.find(i=>i.id===id);if(!meta)throw Error('Unknown gallery image '+id);
 if(style)await mark(parent,style,x-8,y-8,w+16,h+16,style.backing,'frames the pursuit photograph');
 const master=await resolveMaster(P('Image/Window',{Shape:shape,Treatment:'Plain'}));
 const source=resolveImagePaint(master,[]).node as unknown as SceneNode;
 // Copy the system's actual mask path into editable geometry. Resizing a nested
 // instance with MIN constraints does not resize its image, and may be illegal.
 const n=source.type==='VECTOR'?figma.createVector():figma.createRectangle();parent.appendChild(n);
 if(n.type==='VECTOR'&&source.type==='VECTOR')n.vectorPaths=source.vectorPaths;
 if(n.type==='RECTANGLE')n.cornerRadius=Math.min(24,w*.04,h*.08);
 n.resize(w,h);if(shape==='Stepped'&&n.type==='VECTOR')n.vectorPaths=[{windingRule:'NONZERO',data:steppedWindow(w,h)}];
 n.strokes=[];n.x=x;n.y=y;n.name='Pursuit image / '+meta.label+' / '+shape;
 const transform=focalCrop(meta.width,meta.height,w,h,plan.fields.focalPoints?.[id]??meta.focalPoint);
 n.fills=[{type:'IMAGE',imageHash:getHash(id,(bytes as Record<string,string>)[id]),scaleMode:'CROP',imageTransform:transform}];
 n.setPluginData('sac-source-component',master.id);

 return n;
}
export function uploaded(parent:FrameNode,key:string,a:Artwork,x:number,y:number,w:number,h:number,fit:'FIT'|'FILL'='FIT'){
 const n=rect(parent,a.name,x,y,w,h);n.fills=[{type:'IMAGE',imageHash:getHash(key+':'+a.data,a.data),scaleMode:fit}];return n;
}
export async function logo(parent:FrameNode,plan:Plan,name:string,x:number,y:number,w:number,h:number,color=C.ink){const custom=plan.fields.artwork?.[assetKey('brand',name)];if(custom){uploaded(parent,assetKey('brand',name),custom,x,y,w,h);return;}
 const key=brandKey(name),svg=(brands as Record<string,string>)[key];if(!svg){const t=label(parent,'Brand / artwork unresolved',name,w,h*.38,'Bold',color,'CENTER');t.x=x;t.y=y;return;}
 const n=figma.createNodeFromSvg(svg);parent.appendChild(n);n.name='Reference brand logo / '+name;
 for(const child of n.findAll(c=>'fills'in c)){const c=child as GeometryMixin;c.fills=(c.fills as Paint[]).map(p=>p.type==='SOLID'?{...p,color:rgb(color)}:p);}
 const ratio=Math.min(w/n.width,h/n.height);n.rescale(ratio);n.x=x+(w-n.width)/2;n.y=y+(h-n.height)/2;
}
export async function brandRow(parent:FrameNode,plan:Plan,names:string[],w:number){if(!names.length)return;const mobile=w<600,h=mobile?68:136,n=frame(parent,'Approved reference brand logos',w,h),gap=mobile?16:40,pad=mobile?20:70,cw=(w-pad*2-gap*(names.length-1))/names.length;
 for(let i=0;i<names.length;i++)await logo(n,plan,names[i],pad+i*(cw+gap),h*.2,cw,h*.6);return n;
}
export async function cta(parent:FrameNode,value:string,w:number,mobile:boolean,treatment='Ink'){return instance(parent,P('Promo/CTA',{Label:value,Treatment:treatment,'Show icon':false}),0,0,w,mobile?42:76);}
