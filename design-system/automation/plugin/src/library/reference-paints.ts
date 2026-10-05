import {focalCrop,CROP_DEFAULT,type CropRequest} from '../campaign/media';
export type ImageSize={width:number;height:number};
/** Decoding dimensions is optional: Figma can render an existing paint before its size is available. */
export async function referencePaints(fills:readonly Paint[],w:number,h:number,readSize:(hash:string)=>Promise<ImageSize>,crop:CropRequest=CROP_DEFAULT):Promise<{fills:Paint[];fallbackHashes:string[]}>{
 const result:Paint[]=[],fallbackHashes:string[]=[];
 for(const original of fills){
  const p=JSON.parse(JSON.stringify(original)) as Paint;
  if(p.type!=='IMAGE'||!p.imageHash){result.push(p);continue;}
  let size:ImageSize|undefined;
  try{const value=await readSize(p.imageHash);if(Number.isFinite(value.width)&&Number.isFinite(value.height)&&value.width>0&&value.height>0)size=value;}catch{}
  if(!size){
   // Native FILL preserves aspect ratio, hash, filters, blend mode and opacity.
   // A CROP transform requires dimensions; do not reuse it at a different aspect ratio.
   const {imageTransform,scalingFactor,...paint}=p;
   result.push({...paint,scaleMode:'FILL'});fallbackHashes.push(p.imageHash);continue;
  }
  const t=p.imageTransform;
  const authored=t&&Math.abs(t[0][1])+Math.abs(t[1][0])<.001?{x:Math.max(0,Math.min(1,t[0][2]+t[0][0]/2)),y:Math.max(0,Math.min(1,t[1][2]+t[1][1]/2))}:{x:.5,y:.5};
  const point=crop.focus==='centre'?{x:.5,y:.5}:authored;
  result.push({...p,scaleMode:'CROP',imageTransform:focalCrop(size.width,size.height,w,h,point,crop.zoom)});
 }
 return {fills:result,fallbackHashes};
}
