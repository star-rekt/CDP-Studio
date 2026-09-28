import gallery from '../config/gallery.json';
export type Artwork={data:string;width:number;height:number;name:string;productName?:string;brand?:string;price?:string};
export const assetKey=(kind:string,label:string)=>kind+':'+label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function brandKey(label:string){return /north|tnf/i.test(label)?'tnf':/patagonia|^pat$/i.test(label)?'pat':/mountain|mtn|mhw/i.test(label)?'mhw':/^rab$/i.test(label)?'rab':'';}
export function categoryPhoto(label:string){const pursuit=/ski|snowboard/i.test(label)?'ski':/camp/i.test(label)?'camp':'hike';return gallery.images.find(i=>i.pursuits.includes(pursuit)&&(/clothing|apparel/i.test(label)?i.tags.includes('apparel'):true))?.id??gallery.images.find(i=>i.pursuits.includes(pursuit))?.id??'';}
/** Largest aspect-correct image window, panned around the reviewed focal point. */
/** Aspect-correct crop centred on the image's authored focal point. */
export function focalCrop(iw:number,ih:number,w:number,h:number,focus={x:.5,y:.5}):[[number,number,number],[number,number,number]]{
 const ratio=w*ih/(h*iw),sw=Math.min(1,ratio),sh=Math.min(1,1/ratio);
 const clamp=(v:number,max:number)=>Math.max(0,Math.min(max,v));
 return [[sw,0,clamp(focus.x-sw/2,1-sw)],[0,sh,clamp(focus.y-sh/2,1-sh)]];
}
/** Keep stepped cuts at opposite corners; never run a notch through the subject. */
export function steppedWindow(w:number,h:number){const step=Math.min(w,h)*.07;return `M ${step*2} 0 L ${w} 0 L ${w} ${h-step*2} L ${w-step} ${h-step*2} L ${w-step} ${h-step} L ${w-step*2} ${h-step} L ${w-step*2} ${h} L 0 ${h} L 0 ${step*2} L ${step} ${step*2} L ${step} ${step} L ${step*2} ${step} Z`;}
export function validateArtwork(assets:Record<string,Artwork>={}){
 let bytes=0;if(Object.keys(assets).length>80)throw Error('Use up to 80 campaign artwork files.');
 for(const a of Object.values(assets)){if(!a||!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(a.data)||!Number.isFinite(a.width)||!Number.isFinite(a.height)||a.width<=0||a.height<=0)throw Error('Artwork must be a valid PNG or JPEG.');bytes+=a.data.length;if(a.data.length>8_000_000)throw Error('Use artwork under 6 MB per file.');for(const text of [a.name,a.productName,a.brand,a.price])if(text!==undefined&&(typeof text!=='string'||text.length>500))throw Error('Artwork copy is too long.');}
 if(bytes>32_000_000)throw Error('Use under 24 MB of campaign artwork.');
}
