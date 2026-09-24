import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft,planCampaign} from '../src/campaign/planner';
import {boardGroups,sectionMetrics,rowBottom} from '../src/campaign/board';
it.each(['chilly20-brief.md','autumn20-brief.txt'])('groups every %s output once, with mobile screens first and exports separate',name=>{
 const p=planCampaign(readDraft(readFileSync('docs/fixtures/'+name,'utf8'))),groups=boardGroups(p.assets);
 expect(groups.map(g=>g.key)).toEqual(['screens','gt','site-desktop','site-mobile','email-desktop','email-mobile','social']);
 const ids=groups.flatMap(g=>g.assets.map(a=>a.id));expect(ids).toHaveLength(p.assets.length);expect(new Set(ids).size).toBe(ids.length);expect(ids.sort()).toEqual(p.assets.map(a=>a.id).sort());
 expect(groups[0].assets.every(a=>a.preview&&a.viewport==='Mobile')).toBe(true);expect(groups.slice(1).flatMap(g=>g.assets).every(a=>!a.preview)).toBe(true);
 for(const g of groups){const m=sectionMetrics(g.assets);for(const a of g.assets)for(let v=0;v<3;v++){expect(m.columnX(v)+a.width).toBeLessThanOrEqual(m.width-m.padding);if(v<2)expect(m.columnX(v)+a.width).toBeLessThan(m.columnX(v+1));}}
});
it('advances comparison rows past the tallest native result, including expanded email copy',()=>{
 let y=120;for(const heights of [[164,232,184],[200,400,180],[1200,2440,1800]]){const next=rowBottom(y,heights);for(const h of heights)expect(next).toBeGreaterThan(y+h);y=next;}
});
