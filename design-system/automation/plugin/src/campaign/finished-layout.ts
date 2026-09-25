import type {Box} from './variation';
/** Three authored composition families, with explicit wide/tall adaptations. */
export function finishedRegions(direction:number,w:number,h:number):{copy:Box;photos:Box[]}{
 const b=(x:number,y:number,width:number,height:number)=>({x:x*w,y:y*h,width:width*w,height:height*h});
 if(direction===0){
  if(w/h>1.2)return {copy:b(.04,.045,.48,.39),photos:[b(.038,.48,.299,.475),b(.359,.48,.287,.475),b(.668,.31,.295,.33),b(.668,.675,.295,.28)]};
  return {copy:b(.065,.035,.87,.30),photos:[b(.055,.37,.43,.28),b(.515,.37,.43,.58),b(.055,.68,.20,.27),b(.285,.68,.20,.27)]};
 }
 return {copy:direction===1?(w/h>1.2?b(.43,.22,.53,.71):b(.065,.43,.87,.52)):(w/h>1.2?b(.30,.20,.65,.65):b(.055,.40,.89,.52)),photos:[]};
}

import {hashSeed} from './variation';
export function finishedChoice(seed:string,direction:number){
 const number=/^\d+$/.test(seed)?Number(seed):hashSeed(seed),index=((number%6)+direction*2)%6;
 const texture=['Halftone','Topo','Grunge'][Math.floor(index/2)];
 return {index,mirror:index%2===1,texture:'Texture/'+texture,photoOffset:index%4,categoryMode:index%3,brandPhoto:index%2===1,
  description:`${index%2?'Reversed':'Original'} arrangement · ${texture.toLowerCase()} texture · ${['compact cutouts','paired cutouts','brush photo / paired fallback'][index%3]} · ${index%2?'photo':'split'} brand cards`};
}
/** Each click advances to a distinct visible arrangement, even with reference photos locked. */
export function nextFinishedSeed(seed:string){const number=/^\d+$/.test(seed)?Number(seed):hashSeed(seed);return String((number+1)>>>0);}
export function selectedRegions(direction:number,w:number,h:number,seed:string){
 const regions=finishedRegions(direction,w,h);if(!finishedChoice(seed,direction).mirror)return regions;
 const mirror=(b:Box):Box=>({...b,x:w-b.x-b.width});const copy=mirror(regions.copy);if(direction>0&&w/h<=1.2)copy.y=h*.10;return {copy,photos:regions.photos.map(mirror)};
}
