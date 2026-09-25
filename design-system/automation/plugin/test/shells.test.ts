import {it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {exactSlot,SHELL_PAGE,SHELL_SLOTS} from '../src/library/shell-contract';
import {prepareShells,slot} from '../src/main/shells';
import {campaignSurface,heroRegions,styleSet} from '../src/campaign/variation';
import {boardGroups} from '../src/campaign/board';
import {readDraft,planCampaign} from '../src/campaign/planner';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});

it('rejects missing and duplicate semantic slots instead of guessing a target',()=>{
 expect(()=>exactSlot([],'campaign.hero')).toThrow('found 0');
 const n={name:'Slot / campaign.hero'};
 expect(exactSlot([n,{name:'Slot / merchandise'}],'campaign.hero')).toBe(n);
 expect(()=>exactSlot([n,n],'campaign.hero')).toThrow('found 2');
 expect(()=>slot({findAll:()=>[{...n,type:'INSTANCE'}]} as any,'campaign.hero')).toThrow('editable frame');
});
it('keeps GT, hero, merchandise and per-send modules as separate shell responsibilities',()=>{
 for(const kind of ['Home','CPLP','PLP','PDP'] as const){expect(SHELL_SLOTS[kind]).toContain('campaign.gt');expect(SHELL_SLOTS[kind]).toContain('merchandise');}
 expect(SHELL_SLOTS.Email).toEqual(['campaign.top-banner','campaign.hero','campaign.modules']);
});
it('stops before mutation when the first-use reference has been removed',async()=>{
 const createPage=vi.fn();vi.stubGlobal('figma',{root:{children:[]},getNodeByIdAsync:vi.fn().mockResolvedValue(null),createPage});
 await expect(prepareShells()).rejects.toThrow('Missing shell reference');expect(createPage).not.toHaveBeenCalled();
});
it('does not silently recreate an existing library with missing masters',async()=>{
 const createPage=vi.fn(),getNodeByIdAsync=vi.fn();vi.stubGlobal('figma',{root:{children:[{name:SHELL_PAGE,loadAsync:vi.fn(),children:[]}]},getNodeByIdAsync,createPage});
 await expect(prepareShells()).rejects.toThrow('Shell library incomplete');expect(createPage).not.toHaveBeenCalled();expect(getNodeByIdAsync).not.toHaveBeenCalled();
});
it.each(['chilly20-brief.md','autumn20-brief.txt'])('makes all GT phases/viewports discoverable exactly once for %s',name=>{
 const plan=planCampaign(readDraft(readFileSync('docs/fixtures/'+name,'utf8'))),groups=boardGroups(plan.assets);
 const gt=groups.find(g=>g.key==='gt')!;
 expect(gt.assets.map(a=>[a.phase,a.viewport])).toEqual([['Launch','Desktop'],['Launch','Mobile'],['Ends Today','Desktop'],['Ends Today','Mobile']]);
 expect(groups.filter(g=>g!==gt).flatMap(g=>g.assets).some(a=>a.placement==='GT')).toBe(false);
 expect(plan.assets.filter(a=>a.preview).every(a=>a.width===(a.viewport==='Desktop'?1440:411))).toBe(true);
});
it('assigns three distinct brand surfaces and mobile compositions without changing campaign copy',()=>{
 for(let i=0;i<40;i++){
  const styles=styleSet(String(i),'photo',['photo'],false);
  const surfaces=styles.map(campaignSurface);
  expect(surfaces[0]).toBe('#F5EBDF');expect(surfaces[1]).toBe('#FFFFFF');expect(['#79AC41','#F14222']).toContain(surfaces[2]);expect(new Set(surfaces).size).toBe(3);
  expect(new Set(styles.map(s=>JSON.stringify(heroRegions(s,375,740)))).size).toBe(3);
 }
});
