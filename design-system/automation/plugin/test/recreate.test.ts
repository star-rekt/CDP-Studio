import {describe,it,expect} from 'vitest';
import {recreateAll,recreateBoard,RECREATE_BOARDS} from '../src/campaign/recreate';
import {readFileSync} from 'fs';

describe('recreating a reference board from its own record',()=>{
 it('covers all eight study boards',()=>{
  const all=recreateAll();
  expect(all).toHaveLength(8);
  expect(new Set(all.map(b=>b.campaignType))).toEqual(new Set(['bump','flash-sale','named-sale','spend-save']));
 });

 it('rebuilds only requested deliverables, and says what it left out',()=>{
  // A board also holds copy specifications, a cover sheet and screenshots of
  // the live site. Rebuilding those proves nothing about the renderer, so they
  // are skipped WITH a reason rather than silently dropped.
  for(const b of recreateAll()){
   expect(b.assets.length,b.campaign).toBeGreaterThan(0);
   expect(b.assets.length).toBeLessThan(b.totalAssets);
   expect(b.skipped.length,b.campaign).toBeGreaterThan(0);
   for(const s of b.skipped)expect(s.why).toBeTruthy();
   for(const a of b.assets)expect(a.elements.length>0||a.ground).toBeTruthy();
  }
 });

 it('takes every number from the asset being rebuilt',()=>{
  // Nothing here may come from a brief, a grounding or a seeded table.
  const b=recreateBoard('6Bw7kac1iMSRaZLlNnPCeZ')!;
  for(const a of b.assets){
   expect(a.size[0]).toBeGreaterThan(1);
   expect(a.size[1]).toBeGreaterThan(1);
   expect(a.nodeId,'every frame must name the node it was rebuilt from').toBeTruthy();
   if(a.copy){
    const [x,y,w,h]=a.copy.rect;
    for(const n of [x,y,w,h])expect(Number.isFinite(n)).toBe(true);
   }
  }
 });

 it('recovers the offer text from the campaign, or marks it unrecorded',()=>{
  // A dissection stores geometry and colour, not characters. The offer comes
  // from the campaign's own direction block; a campaign that does not state it
  // must say so rather than have words invented for it.
  for(const b of recreateAll()){
   for(const a of b.assets){
    if(a.offerText===null)
     expect(a.missing.some(m=>/offer text/.test(m))||!a.copy,b.campaign).toBe(true);
    else expect(a.offerText.length).toBeGreaterThan(0);
   }
  }
 });

 it('keeps one board list, shared with the panel',()=>{
  // Two lists is how the panel comes to offer a board the rebuild cannot do.
  const json=JSON.parse(readFileSync('src/campaign/recreate-boards.json','utf8'));
  expect(RECREATE_BOARDS).toEqual(json.RECREATE_BOARDS);
  const ui=readFileSync('src/ui/ui.ts','utf8');
  expect(ui).toContain('recreate-boards.json');
  expect(ui,'the UI must not pull the corpus into its bundle').not.toContain("from '../campaign/recreate'");
 });
});
