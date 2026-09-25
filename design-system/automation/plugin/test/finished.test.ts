import {it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {finishedRegions} from '../src/campaign/finished-layout';
import {categorySource,finishedCopy,FINISHED_PAGE} from '../src/library/finished-contract';
import {pathTo,prepareFinishedPack} from '../src/library/finished';
import {readDraft,planCampaign} from '../src/campaign/planner';
afterEach(()=>vi.unstubAllGlobals());
it('keeps collage copy clear of every photograph at site, email and social proportions',()=>{
 for(const [w,h]of [[1440,894],[375,240],[1200,1000],[375,440],[1080,1080],[1080,1920]]){
  const {copy,photos}=finishedRegions(0,w,h);
  for(const b of [copy,...photos]){expect(b.x).toBeGreaterThanOrEqual(0);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(w);expect(b.y+b.height).toBeLessThanOrEqual(h);}
  for(const p of photos)expect(copy.x+copy.width<=p.x||p.x+p.width<=copy.x||copy.y+copy.height<=p.y||p.y+p.height<=copy.y).toBe(true);
 }
});
it('matches pursuit evidence without confusing women/men, ski/snowboard or footwear',()=>{
 expect(["Women's Clothing","Men's Clothing","Women's Footwear",'Snowboard Gear','Ski Gear','Camp & Hike','Bike Gear','Climb Gear'].map(categorySource)).toEqual(['Category/Women','Category/Men','Category/Footwear','Category/Snowboard','Category/Ski','Category/Camp',null,null]);
});
it('replaces historical promotion values and preserves send urgency',()=>{
 expect(finishedCopy('35%','NEW35','Ends Tmr')).toEqual({offer:'35% OFF',fullOffer:'EXTRA 35% OFF',coupon:'CODE NEW35',urgency:'ENDS TOMORROW',prefix:'EXTRA'});
 expect(['Launch','Sustain','Ends Tdy','Final Hrs'].map(p=>finishedCopy('20%','X',p).urgency)).toEqual(['LIMITED TIME','ENDS SOON','ENDS TODAY','FINAL HOURS']);
});
it('resolves semantic paths by exact source identity, including nested targets',()=>{
 const root={id:'a',children:[{id:'b'},{id:'c',children:[{id:'d'}]}]} as any;
 expect(pathTo(root,'d')).toEqual([1,0]);expect(pathTo(root,'a')).toEqual([]);expect(pathTo(root,'missing')).toBeNull();
});
it('fails before mutation if a native source or mapped target is missing',async()=>{
 const createPage=vi.fn();vi.stubGlobal('figma',{root:{children:[]},createPage,getNodeByIdAsync:vi.fn().mockResolvedValue({id:'284:6009',type:'FRAME',children:[]})});
 await expect(prepareFinishedPack(['Site/GT'])).rejects.toThrow('Missing reference slot');expect(createPage).not.toHaveBeenCalled();
});
it('refuses an incomplete installed pack instead of silently rebuilding it',async()=>{
 const createPage=vi.fn(),getNodeByIdAsync=vi.fn();vi.stubGlobal('figma',{root:{children:[{name:FINISHED_PAGE,children:[],loadAsync:vi.fn()}]},createPage,getNodeByIdAsync});
 await expect(prepareFinishedPack(['Site/GT'])).rejects.toThrow('library is incomplete');expect(createPage).not.toHaveBeenCalled();expect(getNodeByIdAsync).not.toHaveBeenCalled();
});
it.each([['chilly20-brief.md',47,5],['autumn20-brief.txt',43,3]])('retains export coverage while adding both desktop home contexts: %s',(name,count,sends)=>{
 const d=readDraft(readFileSync('docs/fixtures/'+name,'utf8')),p=planCampaign(d);
 expect(p.assets.filter(a=>!a.preview)).toHaveLength(Number(count));expect(p.assets.filter(a=>a.preview)).toHaveLength(7);
 expect(p.assets.filter(a=>a.channel==='Email'&&a.viewport==='Desktop')).toHaveLength(Number(sends));
 expect(p.alternatives).toEqual(['1 · Editorial collage','2 · Photo / display offer','3 · Photo / orange ticket']);
 d.fields.imageId='';expect(planCampaign(d).assets.find(a=>a.placement==='HP Hero')!.unresolved).toEqual([]);
});

import {selectedRegions,finishedChoice,nextFinishedSeed} from '../src/campaign/finished-layout';
import {errorMessage} from '../src/shared/errors';
it('shuffle changes rendered arrangements while retaining the locked reference photos and brief',()=>{
 let seed='3315654361';
 for(let i=0;i<24;i++){
  const next=nextFinishedSeed(seed);
  expect(finishedChoice(seed,0).mirror).not.toBe(finishedChoice(next,0).mirror);
  for(const direction of [0,1,2])for(const [w,h]of [[1440,894],[375,440],[1080,1920]]){
   const before=selectedRegions(direction,w,h,seed),after=selectedRegions(direction,w,h,next);
   expect(after).not.toEqual(before);
   for(const b of [after.copy,...after.photos]){expect(b.x).toBeGreaterThanOrEqual(-.001);expect(b.y).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(w+.001);expect(b.y+b.height).toBeLessThanOrEqual(h+.001);}
  }
  seed=next;
 }
});
it('preserves native string and foreign-realm error details',()=>{
 expect(errorMessage('Font PestoFresco not available')).toBe('Font PestoFresco not available');
 expect(errorMessage({message:'Cannot access unloaded page'})).toBe('Cannot access unloaded page');
 expect(errorMessage(new Error('Unknown node'))).toBe('Unknown node');expect(errorMessage({code:'native_failure'})).toContain('native_failure');
});
it('skips an optional brush card when its font is unavailable without mutating the source',async()=>{
 const def=(await import('../src/library/finished-contract')).FINISHED_SOURCES['Category/BrushPhoto'];
 const text={type:'TEXT',characters:'60',fontName:{family:'PestoFresco',style:'Regular'},getRangeAllFontNames:()=>[{family:'PestoFresco',style:'Regular'}]};
 const source={id:def.id,type:'FRAME',children:Object.values(def.roles!).flat().map(id=>({id})),findAllWithCriteria:()=>[text]};
 const createPage=vi.fn();vi.stubGlobal('figma',{mixed:Symbol(),root:{children:[]},createPage,getNodeByIdAsync:vi.fn().mockResolvedValue(source),loadFontAsync:vi.fn().mockRejectedValue('PestoFresco unavailable')});
 const pack=await prepareFinishedPack(['Category/BrushPhoto']);expect(pack.sources.size).toBe(0);expect(pack.warnings.join()).toContain('paired category cards');expect(pack.warnings.join()).toContain('PestoFresco');expect(createPage).not.toHaveBeenCalled();
});
