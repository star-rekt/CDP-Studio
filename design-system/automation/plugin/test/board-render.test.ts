import {it,expect,vi,afterEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft,planCampaign} from '../src/campaign/planner';
vi.mock('../src/main/canvas',()=>({
 C:{white:'#FFFFFF'},paint:(color:string)=>({color}),
 frame:(parent:any,name:string,width:number,height:number)=>{const n:any={name,width,height,children:[]};parent.children.push(n);return n;},
 label:(parent:any,name:string,characters:string,width:number)=>{const n:any={name,characters,width};parent.children.push(n);return n;},
}));
import {renderBoard,boardIndex} from '../src/main/board';
afterEach(()=>vi.unstubAllGlobals());
it('parents every rendered alternative in a named section and aligns rows using actual returned heights',async()=>{
 let id=0;const page:any={children:[],appendChild(n:any){this.children.push(n);}};
 vi.stubGlobal('figma',{createSection:()=>({id:'section-'+(++id),children:[],resizeWithoutConstraints(width:number,height:number){Object.assign(this,{width,height});}})});
 const p=planCampaign(readDraft(readFileSync('docs/fixtures/autumn20-brief.txt','utf8'))),calls:any[]=[];
 const result=await renderBoard(page,p,async(parent,a,v)=>{const n:any={id:a.id+'-'+v,width:a.width,height:Math.max(100,a.height)+v*75};parent.children.push(n);calls.push({parent,node:n,asset:a.id,v});return n;});
 expect(calls).toHaveLength(p.assets.length*3);expect(result.destinations).toHaveLength(7);
 for(const a of p.assets){const row=calls.filter(c=>c.asset===a.id);expect(new Set(row.map(c=>c.parent.id)).size).toBe(1);expect(new Set(row.map(c=>c.node.y)).size).toBe(1);expect(new Set(row.map(c=>c.node.x)).size).toBe(3);}
 for(let i=1;i<page.children.length;i++)expect(page.children[i].y).toBeGreaterThan(page.children[i-1].y+page.children[i-1].height);
 const index=boardIndex(page,p,result.destinations),links=index.children.find((c:any)=>c.name==='Section links');
 expect(links.primaryAxisSizingMode).toBe('FIXED');expect(links.counterAxisSizingMode).toBe('AUTO');
 expect(links.children.map((c:any)=>c.hyperlink.value)).toEqual(result.destinations.map(d=>d.nodeId));
});
