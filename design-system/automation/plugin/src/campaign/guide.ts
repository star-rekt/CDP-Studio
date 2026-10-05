import guideData from '../library/exploration-guide.json';
import {hashSeed} from './variation';

/**
 * Seeded interpreter over the authored exploration guide. Every design choice the generator
 * makes is sampled from this file; nothing about layout, colour or emphasis is decided here.
 */
export type Degree='level-1'|'level-2'|'level-3';
export type Choice=Record<string,string>;
export type Enforcement='hard'|'advisory';

type Guide={
 invariants:{id:string;rule:string;evidence:string;enforcement:Record<string,string>}[];
 axes:Record<string,{focus:string;values:string[]}>;
 degrees:Record<string,{name:string;intent:string;enforcement:string;fixed?:string[];
  weights:Record<string,Record<string,number>>}>;
 parameters:Record<string,Record<string,{focus?:string;zoom?:number;rationale?:string}>>;
 pendingCapabilities:{id:string;need:string;status:string}[];
};
export const guide=guideData as unknown as Guide;
export const DEGREES:Degree[]=['level-1','level-2','level-3'];
export const degreeName=(d:Degree)=>guide.degrees[d].name;
export const enforcementOf=(d:Degree):Enforcement=>guide.degrees[d].enforcement==='hard'?'hard':'advisory';

/**
 * Numeric settings the guide attaches to an axis value. The axis says which option was chosen;
 * this says how much. Returns an empty object when the guide declares nothing, so a renderer
 * falls back to its neutral default rather than inventing a number.
 */
export function parameters(axis:string,value:string):{focus?:string;zoom?:number}{
 return guide.parameters?.[axis]?.[value]??{};
}

/** Independent stream per axis, so axes never move in lockstep with the seed. */
function stream(seed:string,axis:string){
 let s=hashSeed('sac-guide-v1|'+seed+'|'+axis);
 return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}

function pickWeighted(weights:Record<string,number>,r:number):string{
 const entries=Object.entries(weights).filter(([,w])=>w>0);
 if(!entries.length)throw Error('Axis has no weighted options');
 const total=entries.reduce((a,[,w])=>a+w,0);
 let t=r*total;
 for(const [value,w] of entries){t-=w;if(t<=0)return value;}
 return entries[entries.length-1][0];
}

/** Resolve one value per axis for a degree. Same seed and degree always replay. */
export function sample(degree:Degree,seed:string):Choice{
 const cfg=guide.degrees[degree];
 if(!cfg)throw Error('Unknown exploration degree '+degree);
 const out:Choice={};
 for(const [axis,weights] of Object.entries(cfg.weights))
  out[axis]=pickWeighted(weights,stream(seed,axis)());
 return out;
}
