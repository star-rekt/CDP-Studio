import {C,paint} from './canvas';
import {notchPath,type ReplayElement} from '../campaign/exploration';

/** Cuts the photograph around the copy that was actually set.
 *
 *  Called after the copy is placed, because the staircase is a function of the
 *  laid-out lines: a three-line offer and a five-line one need different
 *  notches, which is why a captured path could never reproduce the interlock.
 *  Returns how many photographs were reshaped. */
export function notchAroundCopy(
 frame:FrameNode,lines:{x:number;y:number;width:number;height:number}[],
 opts:{side:'left'|'right';stroke?:string|null;strokeW?:number|null;radius?:number|null},
):number{
 if(!lines.length)return 0;
 const fb=frame.absoluteBoundingBox;if(!fb)return 0;
 const photos=frame.children.filter((n):n is SceneNode&GeometryMixin=>
  /Reference photo/.test(n.name)&&'fills'in n);
 let cut=0;
 for(const node of photos){
  const b=node.absoluteBoundingBox;if(!b||b.width<8||b.height<8)continue;
  // Replace in place. appendChild put the re-cut photograph on top of the copy
  // it was cut to make room for.
  const at=frame.children.indexOf(node);
  // Copy boxes in the element's own coordinates.
  const local=lines.map(l=>({x:l.x-(b.x-fb.x),y:l.y-(b.y-fb.y),width:l.width,height:l.height}))
   .filter(l=>l.y+l.height>0&&l.y<b.height&&l.x+l.width>0&&l.x<b.width);
  if(!local.length)continue;
  const d=notchPath(local,b.width,b.height,Math.max(12,b.width*0.035),opts.side);
  if(!d)continue;
  try{
   const v=figma.createVector();
   frame.insertChild(at<0?frame.children.length:at,v);
   v.vectorPaths=[{windingRule:'NONZERO',data:d}];
   v.resize(b.width,b.height);v.x=b.x-fb.x;v.y=b.y-fb.y;
   v.name=node.name+' / notched around copy';
   // Round the staircase. The campaign states the radius; the element it
   // replaces carries it when the campaign does not.
   const nodeRad=(node as {cornerRadius?:unknown}).cornerRadius;
   const rad=opts.radius!=null?opts.radius:(typeof nodeRad==='number'?nodeRad:0);
   if(rad>0)v.cornerRadius=rad;
   v.fills=node.fills;
   // createVector() comes with a black stroke. Carrying the original's border
   // when it had one, and clearing it otherwise, is the difference between an
   // accent outline and a black box around every photograph.
   const had=(Array.isArray(node.strokes)?node.strokes:[]).filter(x=>x.visible!==false);
   if(opts.stroke){v.strokes=[paint(opts.stroke)];
    if(opts.strokeW)v.strokeWeight=Math.max(0.5,opts.strokeW*b.width);v.strokeAlign='CENTER';}
   else if(had.length){v.strokes=node.strokes;
    if(typeof node.strokeWeight==='number')v.strokeWeight=node.strokeWeight;
    v.strokeAlign=node.strokeAlign;}
   else v.strokes=[];
   node.remove();cut++;
  }catch(e){/* leave the rectangle in place rather than losing the photograph */}
 }
 return cut;
}

/** Snap a captured colour to the nearest brand colour, so a reference's fills
 *  stay on palette. A colour that matches nothing is kept as measured. */
export function onPalette(hex:string|null):string|null{
 if(!hex)return null;
 const rgb=(x:string)=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));
 const a=rgb(hex);let best:string|null=null,dist=Infinity;
 for(const v of Object.values(C)){const b=rgb(v);
  const d=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
  if(d<dist){dist=d;best=v;}}
 // Only fix a rounding-level difference. A wider threshold let a captured
 // colour snap to an unrelated palette entry -- a copy field came out navy.
 return dist<=12?best:hex;
}

/** Draws a reference board's structural elements onto a frame.
 *
 *  Every element is built the same way: an outline or a rectangle, a fill, a
 *  border. The function never asks what an element represents -- a cut-out
 *  field, a photo tile and a plate all take this one path, which is why a
 *  device nobody anticipated still appears. */
export async function replayOnto(
 n:FrameNode,els:ReplayElement[],
 photoFor:(box:{x:number;y:number;width:number;height:number},i:number)=>Promise<RectangleNode>,
):Promise<{copyHost:ReplayElement|undefined;drawn:number;skipped:string[]}>{
 let imageIndex=0,drawn=0;const skipped:string[]=[];
 // Only treat a full-frame image as a surface when other imagery exists; if it
 // is the board's only photograph, it is the photograph.
 const hasTiles=els.some(e=>e.fill==='image'&&!e.coversFrame);
 for(const e of els){
  const {box}=e;
  if(box.width<2||box.height<2)continue;
  // A reference-derived element must never be able to abort a build. Anything
  // that will not draw is skipped and named, and the rest of the board still
  // renders -- the same rule as a mismatched reference degrading, not blocking.
  try{
  let node:VectorNode|RectangleNode;
  const usePath=e.kind==='vector'&&e.path&&e.path.length
   &&e.path.every(p=>typeof p.data==='string'&&/^[Mm]/.test(p.data.trim()));
  if(usePath){
   const v=figma.createVector();n.appendChild(v);
   // The outline is the reference's own, copied and rescaled. An outline Figma
   // cannot parse throws here and is caught below.
   v.vectorPaths=(e.path as {windingRule:string;data:string}[]).map(p=>({
    windingRule:(p.windingRule==='EVENODD'?'EVENODD':'NONZERO') as VectorPath['windingRule'],
    data:p.data}));
   if(v.width>0&&v.height>0)v.resize(Math.max(1,box.width),Math.max(1,box.height));
   // A vector's corners round too. Skipping this is why every outline was sharp.
   if(e.radius!=null&&e.radius>0)v.cornerRadius=e.radius;
   node=v;
  }else{
   const r=figma.createRectangle();n.appendChild(r);
   r.resize(Math.max(1,box.width),Math.max(1,box.height));
   if(e.radius!=null)r.cornerRadius=e.radius;
   node=r;
  }
  node.x=box.x;node.y=box.y;
  node.name=(e.fill==='image'?'Reference photo':e.holdsText?'Reference copy field':'Reference element')
   +(e.strokeColor?' / outlined':'');
  if(e.role==='texture'||e.role==='accent-field'){
   // Interpreted as a surface. No inference needed.
   node.name='Reference '+e.role;
   node.fills=[paint(onPalette(e.fillColor)??C.cream)];
  }else if(e.role==='photo-bleed'||e.role==='photo-tile'){
   const carrier=await photoFor(box,imageIndex++);
   const stack=(Array.isArray(carrier.fills)?carrier.fills:[]).filter(f=>f.visible!==false);
   const img=[...stack].reverse().find(f=>f.type==='IMAGE') as ImagePaint|undefined;
   carrier.remove();
   if(img){
    let po:ImagePaint=img.scaleMode==='CROP'&&!img.imageTransform?{...img,scaleMode:'FILL' as const}:img;
    if(po.scaleMode==='CROP'&&po.imageTransform){
     const m=po.imageTransform,sw=m[0][0],sh=m[1][1];
     const spread=[[0.5,0.42],[0.24,0.5],[0.76,0.5],[0.5,0.72],[0.34,0.3],[0.68,0.66]];
     const [fx,fy]=spread[(imageIndex-1)%spread.length];
     const cl=(v:number,mx:number)=>Math.max(0,Math.min(Math.max(0,mx),v));
     po={...po,imageTransform:[[sw,0,cl(fx-sw/2,1-sw)],[0,sh,cl(fy-sh/2,1-sh)]]};
    }
    node.fills=[po];
   }else node.fills=[];
   node.name='Reference '+e.role;
  }else if(e.fill==='image'&&e.coversFrame&&hasTiles){
   // Keep the ground a ground. The type is placed against it.
   node.name='Reference ground';
   node.fills=[paint(C.cream)];
  }else if(e.fill==='image'){
   // One photograph per element. The carrier can hold a whole stack -- a
   // backing plus every collage image -- and copying the stack put all four
   // photographs on every tile.
   const carrier=await photoFor(box,imageIndex++);
   const stack=(Array.isArray(carrier.fills)?carrier.fills:[]).filter(f=>f.visible!==false);
   const img=[...stack].reverse().find(f=>f.type==='IMAGE') as ImagePaint|undefined;
   carrier.remove();
   if(img){
    // A CROP paint with no imageTransform throws 'crop is not initialized';
    // FILL needs none and still covers the element.
    let paintOut:ImagePaint=img.scaleMode==='CROP'&&!img.imageTransform
     ?{...img,scaleMode:'FILL' as const}:img;
    if(paintOut.scaleMode==='CROP'&&paintOut.imageTransform){
     // Pan each element to a different part of its source. Without this every
     // tile takes the centre and four photographs read as one repeated crop.
     const m=paintOut.imageTransform,sw=m[0][0],sh=m[1][1];
     const spread=[[0.5,0.42],[0.24,0.5],[0.76,0.5],[0.5,0.72],[0.34,0.3],[0.68,0.66]];
     const [fx,fy]=spread[(imageIndex-1)%spread.length];
     const clamp=(v:number,max:number)=>Math.max(0,Math.min(Math.max(0,max),v));
     paintOut={...paintOut,imageTransform:[
      [sw,0,clamp(fx-sw/2,1-sw)],[0,sh,clamp(fy-sh/2,1-sh)]]};
    }
    node.fills=[paintOut];
   }else node.fills=stack.length?[stack[stack.length-1]]:[];
  }else if(e.fill==='solid'){const c=onPalette(e.fillColor);node.fills=c?[paint(c)]:[];}
  else node.fills=[];
  if(e.strokeColor){
   const sc=onPalette(e.strokeColor);
   if(sc){node.strokes=[paint(sc)];
    if(e.strokeWeight)node.strokeWeight=Math.max(0.5,e.strokeWeight);
    if(e.strokeAlign==='INSIDE'||e.strokeAlign==='OUTSIDE'||e.strokeAlign==='CENTER')node.strokeAlign=e.strokeAlign;}
  }else node.strokes=[];
  drawn++;
  }catch(err){skipped.push((e.kind==='vector'?'outline':'element')+' '+
   Math.round(box.width)+'x'+Math.round(box.height)+': '+
   (err instanceof Error?err.message:String(err)));}
 }
 // A copy field is only a host if it is big enough to hold a lockup. The
 // smallest text-bearing element is usually the CTA plate, and insetting the
 // offer into a button is not a layout.
 const frameArea=n.width*n.height;
 const hosts=els.filter(e=>e.holdsText&&!e.coversFrame
  &&e.box.width*e.box.height>frameArea*0.10&&e.box.width>n.width*0.25);
 return {copyHost:hosts.sort((a,b)=>b.box.width*b.box.height-a.box.width*a.box.height)[0],drawn,skipped};
}
