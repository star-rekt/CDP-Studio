import {VERSION} from '../shared/version';
import type {Plan} from './planner';
/** File-local audit data: no API credentials or embedded artwork bytes. */
export function diagnosticChunks(plan:Plan):string[]{
 const snapshot={version:VERSION,sourceFingerprint:plan.sourceFingerprint,briefText:plan.briefText,styleSeed:plan.styleSeed,exploration:plan.exploration,
  fields:{name:plan.fields.name,offer:plan.fields.offer,code:plan.fields.code,dates:plan.fields.dates,cta:plan.fields.cta,copy:plan.fields.copy},
  outputs:plan.assets.map(({modules,...a})=>({...a,modules:modules.map(m=>({id:m.id,kind:m.kind,label:m.label,requirementIds:m.requirementIds}))})),issues:plan.issues};
 const chars=Array.from(JSON.stringify(snapshot)),chunks:string[]=[];
 // At most 40KB UTF-8 per value, below Figma's plugin-data entry limit.
 for(let i=0;i<chars.length;i+=10000)chunks.push(chars.slice(i,i+10000).join(''));
 return chunks;
}
