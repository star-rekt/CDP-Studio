import {it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft,planCampaign,assertBuildable} from '../src/campaign/planner';
import {extractBrief} from '../src/campaign/brief';
import {diagnosticChunks} from '../src/campaign/diagnostics';
import {buildCampaign} from '../src/main/render';
const source=readFileSync('docs/fixtures/autumn20-brief.txt','utf8');
afterEach(()=>vi.unstubAllGlobals());
it('maps the exact AUTUMN20 brief to three sends, nine modules and both viewport sizes',()=>{
 const d=readDraft(source),p=planCampaign(d);expect(d.fields).toMatchObject({code:'AUTUMN20',offer:'20%',dates:'September 19–September 21, 2026',cta:'Shop Now'});
 expect(p.blockingIssues).toEqual([]);const sends=p.assets.filter(a=>a.channel==='Email'&&a.viewport==='Desktop');
 expect(sends.map(a=>a.phase)).toEqual(['Launch','Ends Tmr','Ends Tdy']);expect(sends.map(a=>a.modules.map(m=>m.kind))).toEqual([['hero','products','brands'],['hero','products','brands'],['hero','products','products']]);
 for(const a of p.assets.filter(a=>a.viewport==='Desktop'&&!a.preview))expect(p.assets.find(m=>m.id===a.id+'-mobile')).toMatchObject({viewport:'Mobile',width:375,requirementIds:a.requirementIds});
 expect(p.assets.filter(a=>!a.preview)).toHaveLength(43);expect(p.assets.filter(a=>a.preview)).toHaveLength(7);
});
it('keeps launch and ends-today aliases, separate PLP/PDP badges and all mobile screen previews',()=>{
 const p=planCampaign(readDraft(source));for(const placement of ['HP Hero','GT','CB'])expect(p.assets.filter(a=>a.placement===placement&&a.viewport==='Desktop'&&!a.preview).map(a=>a.phase)).toEqual(['Launch','Ends Today']);
 for(const placement of ['PLP Badging','PDP Badging'])for(const viewport of ['Desktop','Mobile'])expect(p.assets.filter(a=>a.placement===placement&&a.viewport===viewport&&!a.preview)).toHaveLength(1);
 expect(p.assets.filter(a=>a.preview&&a.viewport==='Mobile').map(a=>a.preview).sort()).toEqual(['CPLP','Home','Home','PDP','PLP']);
 for(const viewport of ['Desktop','Mobile'])expect(p.assets.filter(a=>a.category&&a.viewport===viewport)).toHaveLength(9);
 expect(p.issues.some(i=>i.includes('derived from the requested CPLP text links'))).toBe(true);
});
it('preserves comma-separated brands, plain product headings, duplicate Section 2 and no-percent brand copy',()=>{
 const p=planCampaign(readDraft(source)),sends=p.assets.filter(a=>a.channel==='Email'&&a.viewport==='Desktop');
 for(const m of sends.flatMap(a=>a.modules).filter(m=>m.kind==='brands')){expect(m.items).toEqual(['TNF','PAT','Rab','MTN HDWR']);expect(m.heading).not.toContain('%');}
 expect(sends[0].modules[1].heading).toBe('Extra 20% Off Fall Favorites');expect(sends[2].modules[2].heading).toBe('Extra 20% Off Best Sellers');
 for(const m of sends.flatMap(a=>a.modules).filter(m=>m.kind==='hero')){expect(m.cta).toBe('Shop Now');expect(m.brands).toHaveLength(4);expect(m.banner).not.toMatch(/Callout to/);}
 for(const r of p.requirements)expect(source.slice(r.source!.start,r.source!.end)).toBe(r.sourceQuote);
});
it.each(['Email 1: Launch','E 1 — Launch','E1 - Launch','**E1: Launch**'])('recognizes %s while retaining literal evidence',heading=>{
 const s=source.replace('E1: Launch',heading);const p=planCampaign(readDraft(s));expect(p.assets.filter(a=>a.channel==='Email'&&a.viewport==='Desktop')).toHaveLength(3);expect(p.blockingIssues).toEqual([]);for(const r of extractBrief(s).requirements)expect(s.slice(r.source!.start,r.source!.end)).toBe(r.sourceQuote);
});
it('stops orphan email sections before component lookup or page creation',async()=>{
 const d=readDraft(source.replace(/^E\d+: .+$/gm,'Unrecognized send heading'));const p=planCampaign(d);expect(()=>assertBuildable(p)).toThrow('requested outputs are not mapped');
 vi.stubGlobal('figma',{createPage:vi.fn()});await expect(buildCampaign(d)).rejects.toThrow('No artwork created');expect(figma.createPage).not.toHaveBeenCalled();
});
it('retains source and output evidence without storing uploaded artwork bytes',()=>{
 const d=readDraft(source);d.fields.artwork={'product:1':{name:'Test',width:100,height:100,data:'data:image/png;base64,aGVsbG8='}};const p=planCampaign(d),chunks=diagnosticChunks(p),snapshot=JSON.parse(chunks.join(''));
 expect(snapshot.briefText).toBe(source);expect(snapshot.sourceFingerprint).toBe(extractBrief(source).sourceFingerprint);expect(snapshot.outputs).toHaveLength(p.assets.length);expect(chunks.join('')).not.toContain('base64');for(const c of chunks)expect(Buffer.byteLength(c)).toBeLessThanOrEqual(40000);
});
