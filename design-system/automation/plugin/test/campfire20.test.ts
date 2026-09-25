import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft,planCampaign,assertBuildable} from '../src/campaign/planner';
const source=readFileSync('docs/fixtures/campfire20-brief.md','utf8');
it('reads the legacy Bump offer, coupon and dates without CLAUDE INFO or manual entry',()=>{
 expect(readDraft(source).fields).toMatchObject({name:'CAMPFIRE20 Bump',offer:'20%',code:'CAMPFIRE20',dates:'6/19–6/22'});
});
it.each(['(x2)','x2','(×2)'])('recognizes old banner aliases with %s counts and keeps their phase lists together',count=>{
 const p=planCampaign(readDraft(source.replaceAll('(x2)',count)));expect(p.blockingIssues).toEqual([]);expect(()=>assertBuildable(p)).not.toThrow();
 for(const placement of ['GT','CB'])for(const viewport of ['Desktop','Mobile'])expect(p.assets.filter(a=>a.placement===placement&&a.viewport===viewport).map(a=>a.phase)).toEqual(['Launch','Ends Today']);
 expect(p.assets.filter(a=>a.placement==='HP Hero'&&!a.preview)).toHaveLength(2);
});
it('retains inline landing-page categories and their literal evidence',()=>{
 const p=planCampaign(readDraft(source));expect(p.assets.filter(a=>a.category&&a.viewport==='Mobile').map(a=>a.category)).toEqual(["Men's Clothing","Women's Clothing","Men's Footwear","Women's Footwear",'Camp Gear','Climb Gear','Bike Gear']);
 for(const r of p.requirements)expect(source.slice(r.source!.start,r.source!.end)).toBe(r.sourceQuote);
});
it('provides a clearly unresolved email starter without inventing a send sequence or merchandise',()=>{
 const p=planCampaign(readDraft(source)),emails=p.assets.filter(a=>a.channel==='Email');expect(emails).toHaveLength(2);
 for(const a of emails){expect(a.placement).toContain('scope unconfirmed');expect(a.modules.map(m=>m.kind)).toEqual(['hero']);expect(a.unresolved.join()).toContain('without send dates/count');}
 expect(p.handoff.find(h=>h.id==='email-requested-scope')?.unresolved).toBe(true);
 const represented=new Set([...p.assets.flatMap(a=>a.requirementIds),...p.handoff.map(h=>h.id)]);expect(p.requirements.filter(r=>!represented.has(r.id))).toEqual([]);
});
