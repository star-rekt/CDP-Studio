import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {campaignSupport} from '../src/campaign/support';
import {readDraft,planCampaign} from '../src/campaign/planner';
const brief=readFileSync('docs/fixtures/spend-save-brief.txt','utf8');
it('identifies the primary Spend & Save offer without borrowing E6’s unrelated 70% discount',()=>{
 const d=readDraft(brief);expect(d.fields.offer).toBe('Spend/Save: Spend $200 Save $40');expect(d.fields.name).toBe('Spend and Save');expect(d.fields.dates).toBe('9/26-9/29');expect(campaignSupport(brief).kind).toBe('Spend & Save');
 expect(()=>planCampaign(d)).toThrow('Spend & Save is not supported');
});
it('does not turn an unsupported no-code cart promotion into a coupon bump when fields are filled',()=>{
 const d=readDraft(brief);Object.assign(d.fields,{name:'Spend and Save',offer:'20%',code:'SPEND200SAVE40SEPT',dates:'9/26–9/29'});expect(()=>planCampaign(d)).toThrow('Spend & Save is not supported');
});
it('keeps Bump supported and names the actual missing or malformed field',()=>{
 const d=readDraft(readFileSync('docs/fixtures/chilly20-brief.md','utf8'));expect(campaignSupport(d.briefText).supported).toBe(true);
 d.fields.code='';expect(()=>planCampaign(d)).toThrow('Missing Bump campaign fields: coupon code.');d.fields.code='X';d.fields.offer='$40';expect(()=>planCampaign(d)).toThrow('Bump offer must be a percentage');
});
it('handles inline, markdown and no-sale-type Spend & Save briefs',()=>{
 for(const text of ['**Sale Type:** Spend & Save','Sale Type: Spend and Save','Spend $200, Save $40 — auto-applied at checkout'])expect(campaignSupport(text).kind).toBe('Spend & Save');
});
