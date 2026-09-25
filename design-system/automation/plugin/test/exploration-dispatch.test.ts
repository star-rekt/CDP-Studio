import {it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
const calls=vi.hoisted(()=>({render:vi.fn().mockResolvedValue({id:'rendered'})}));
vi.mock('../src/main/exploration-render',()=>({explorationHero:calls.render}));
import {finishedHero} from '../src/main/finished-render';
import {readDraft,planCampaign} from '../src/campaign/planner';
it('the production campaign renderer dispatches levels 2 and 3 to the new native renderer',async()=>{
 const plan=planCampaign(readDraft(readFileSync('docs/fixtures/autumn20-brief.txt','utf8')));
 for(const direction of [1,2]){const n=await finishedHero({} as any,{} as any,plan,'Launch',direction,375,440);expect(n.id).toBe('rendered');expect(calls.render).toHaveBeenLastCalledWith(expect.anything(),plan,'Launch',direction,375,440,expect.any(Function),false);}
});
