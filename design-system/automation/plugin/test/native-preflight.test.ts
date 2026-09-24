import {it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft} from '../src/campaign/planner';
import {buildCampaign} from '../src/main/render';
import * as library from '../src/library/render';
import {resolveImagePaint} from '../src/library/images';
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
it('fails missing fonts before creating a page or mutating the document',async()=>{
 vi.stubGlobal('figma',{loadFontAsync:vi.fn().mockResolvedValue(undefined),createPage:vi.fn()});
 vi.spyOn(library,'resolveMaster').mockResolvedValue({} as ComponentNode);
 vi.spyOn(library,'loadFonts').mockRejectedValue(new Error('Quiet Sans missing'));
 const d=readDraft(readFileSync('docs/fixtures/chilly20-brief.md','utf8'));
 await expect(buildCampaign(d)).rejects.toThrow('Quiet Sans missing');expect(figma.createPage).not.toHaveBeenCalled();
});
it('binds a visible image when hidden alternate branches exist and rejects genuine ambiguity',()=>{
 const photo={name:'Image',fills:[{type:'IMAGE'}]},hidden={name:'Alternate',visible:false,children:[{name:'Image',fills:[{type:'IMAGE'}]}]};
 const root={name:'Root',children:[photo,hidden]};expect(resolveImagePaint(root,[]).node).toBe(photo);
 hidden.visible=true;expect(()=>resolveImagePaint(root,[])).toThrow('image_slot');
});
