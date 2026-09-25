import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft,planCampaign,matchingImages} from '../src/campaign/planner';
import {extractBrief} from '../src/campaign/brief';
import {urgency} from '../src/main/copy';
const brief=readFileSync(new URL('../docs/fixtures/chilly20-brief.md',import.meta.url),'utf8');
const draft=()=>{const d=readDraft(brief);d.fields.socialFormats=['Square','Portrait','Story'];return d;};
describe('Deterministic full-campaign planning',()=>{
 it('extracts the supplied offer, code, dates and all five email sends',()=>{const d=draft(),p=planCampaign(d);expect(d.fields.offer).toBe('20%');expect(d.fields.code).toBe('CHILLY20');expect(d.fields.dates).toBe('10/2 - 10/5');expect(p.requirements).toHaveLength(103);expect(p.assets.filter(a=>a.channel==='Email'&&a.viewport==='Desktop')).toHaveLength(5);});
 it('is reproducible without a model, clock or random choice',()=>{expect(planCampaign(draft())).toEqual(planCampaign(draft()));});
 it('keeps all 14 email modules and six categories per requested grid',()=>{const p=planCampaign(draft()),ms=p.assets.filter(a=>a.viewport==='Desktop').flatMap(a=>a.modules);expect(ms).toHaveLength(14);expect(ms.filter(m=>m.kind==='categories')).toHaveLength(3);for(const m of ms.filter(m=>m.kind==='categories'))expect(m.items).toHaveLength(6);expect(ms.filter(m=>m.phase==='10/5: Final Hrs').map(m=>m.kind)).toEqual(['hero','products','products']);});
 it('includes site phases, both badge sizes, all chosen social formats and all nonvisual requests',()=>{const p=planCampaign(draft());expect(p.assets.filter(a=>a.channel==='Site')).toHaveLength(41);expect(p.assets.filter(a=>a.channel==='Paid Social').map(a=>a.height)).toEqual([1080,1350,1920]);expect(p.handoff.some(h=>h.label.includes('Affiliate'))).toBe(true);expect(p.handoff.some(h=>h.label.includes('Operations'))).toBe(true);expect(p.handoff.filter(h=>h.label.includes('CPLP text link'))).toHaveLength(9);expect(p.assets).toHaveLength(54);});
 it('accounts for every requirement without declaring missing merchandise complete',()=>{const p=planCampaign(draft()),ids=new Set([...p.assets.flatMap(a=>a.requirementIds),...p.handoff.map(h=>h.id)]);expect(p.requirements.filter(r=>!ids.has(r.id))).toEqual([]);expect(p.assets.filter(a=>a.channel==='Email').every(a=>a.unresolved.length>0)).toBe(true);expect(p.inputs.some(i=>/cutouts/i.test(i))).toBe(true);expect(p.handoff.find(h=>h.id==='site-rules-destination')?.unresolved).toBe(true);});
 it('respects explicit social deselection and does not invent a matching image',()=>{const d=readDraft(brief);d.fields.pursuit='bike';d.fields.imageId='';d.fields.socialFormats=[];d.fields.referenceImagery=false;const p=planCampaign(d);expect(p.assets.filter(a=>a.channel==='Paid Social')).toEqual([]);expect(p.issues.some(i=>i.includes('choose requested formats'))).toBe(true);expect(matchingImages('bike')).toEqual([]);expect(p.assets.find(a=>a.placement==='HP Hero')?.unresolved.length).toBeGreaterThan(0);});
 it('rejects missing fields, unsupported formats and cross-pursuit image selection',()=>{for(const key of ['name','offer','code','dates'] as const){const d=draft();d.fields[key]='';expect(()=>planCampaign(d)).toThrow();}const d=draft();d.fields.pursuit='bike';expect(()=>planCampaign(d)).toThrow('pursuit');d.fields.imageId='';d.fields.socialFormats=['guess'];expect(()=>planCampaign(d)).toThrow('formats');});
 it('retains unknown sections and free text as review issues instead of dropping them',()=>{const d=draft();d.briefText+='\n# SMS\nCreate a special text message.\n';expect(planCampaign(d).issues.some(x=>x.includes('SMS'))).toBe(true);});
 it('applies editable copy without changing the source brief',()=>{const d=draft();d.fields.copy['email-10-2-launch-top-banner']='New banner';const p=planCampaign(d);expect(p.assets.find(a=>a.id==='email-10-2-launch')!.modules[0].banner).toBe('New banner');expect(p.briefText).toBe(brief);});
 it('uses distinct urgency for each of the five sends without fact checking dates',()=>{expect(['10/2: Launch','10/3: Sustain','10/4: Ends Tmr','10/5: Ends Tdy','10/5: Final Hrs'].map(urgency)).toEqual(['Limited Time','Ends Soon','Ends Tomorrow','Ends Today','Final Hours']);});
 it('preserves source evidence and duplicate send/section labels',()=>{for(const r of extractBrief(brief).requirements)expect(brief.slice(r.source!.start,r.source!.end)).toBe(r.sourceQuote);});
});

describe('Copied brief formatting',()=>{
 it.each(['plain','bold','inline','entities'])('prefills name, date, code and exact CTA from %s labels',format=>{
  const pairs=[['Sale Name','CHILLY20 Bump'],['Offer','20% off'],['Code','CHILLY20'],['Dates','10/2 - 10/5'],['CTA','Shop Fall Gear']];
  const source=pairs.map(([k,v])=>format==='plain'?`${k}: ${v}`:format==='inline'?`**${k}:** ${v}`:format==='entities'?`**${k}:&#x20;**${v}`:`**${k}**\r\n\r\n${v}`).join('\n\n');
  const d=readDraft(source);expect(d.fields).toMatchObject({name:'CHILLY20 Bump',offer:'20%',code:'CHILLY20',dates:'10/2 - 10/5',cta:'Shop Fall Gear'});expect(d.briefText).toBe(source);
 });
 it('does not read the next field heading as the missing field value',()=>{const d=readDraft('**Dates**\n\n**Categories**\nCamp & Hike\n');expect(d.fields.dates).toBe('');});
 it('accepts the full brief with bold headings and blank lines between every paragraph',()=>{
  const source=brief.replace(/^#{1,6} (.+)$/gm,'**$1**').replace(/\n/g,'\n\n');
  const d=readDraft(source);expect(d.fields).toMatchObject({name:'CHILLY20 Bump',offer:'20%',code:'CHILLY20',dates:'10/2 - 10/5',cta:'Shop Extra 20% Off'});expect(planCampaign(d).assets.filter(a=>a.channel==='Email'&&a.viewport==='Desktop')).toHaveLength(5);
 });
});
