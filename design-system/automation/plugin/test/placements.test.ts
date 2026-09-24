import {it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {readDraft,planCampaign} from '../src/campaign/planner';

// Record production renderer commands. This verifies structure/content, not font metrics or pixels.
vi.mock('../src/main/canvas',async importOriginal=>{
 const real=await importOriginal<typeof import('../src/main/canvas')>();
 const node=(parent:any,type:string,w:number,h:number,props:any={})=>{
  const n:any={type,width:w,height:h,x:0,y:0,children:[],...props};
  n.resize=(width:number,height:number)=>{n.width=width;n.height=height;};parent.children.push(n);return n;
 };
 return {...real,
  frame:(p:any,_name:string,w:number,h:number,auto=false)=>node(p,'FRAME',w,h,{layoutMode:auto?'VERTICAL':'NONE'}),
  stack:(p:any,_name:string,w:number,gap=16,pad=0)=>node(p,'FRAME',w,1,{layoutMode:'VERTICAL',itemSpacing:gap,padding:pad}),
  label:(p:any,_name:string,text:string,w:number,size:number,weight='Regular',color='#101010',align='LEFT')=>node(p,'TEXT',w,size*1.15,{characters:text,fontSize:size,weight,color,textAlignHorizontal:align}),
  rect:(p:any,_name:string,x:number,y:number,w:number,h:number,fill:string)=>node(p,'RECTANGLE',w,h,{x,y,fill}),
  texture:(p:any,w:number,h:number)=>node(p,'TEXTURE',w,h),
  mark:async(p:any,s:any,x:number,y:number,w:number,h:number,family:string,_target:string,color=s.accent)=>node(p,'INSTANCE',w,h,{x,y,family,color}),
  instance:async(p:any,recipe:any,x:number,y:number,w:number,h:number)=>node(p,'INSTANCE',w,h,{x,y,recipe}),
 };
});
vi.mock('../src/main/assets',()=>({
 photo:async(p:any,_plan:any,id:string,x:number,y:number,width:number,height:number)=>{const n={type:'IMAGE',id,x,y,width,height};p.children.push(n);return n;},
 cta:async(p:any,text:string,width:number,_mobile:boolean,treatment:string)=>{const n={type:'CTA',text,width,treatment};p.children.push(n);return n;},
}));
import {compact,categoryTile,badgeFrame} from '../src/main/placements';
const brief=readFileSync('docs/fixtures/chilly20-brief.md','utf8');
const serialize=(node:any)=>JSON.stringify(node,(_key,v)=>typeof v==='function'?undefined:v);
function text(node:any):string{return [node.characters||node.text||'',...(node.children??[]).map(text)].join(' ');}

it('renders three different mobile GT/CB structures even with the same accent color and copy',async()=>{
 const p=planCampaign(readDraft(brief));for(const s of p.styles){s.accent='Orange';s.cta='Ink';}
 for(const placement of ['GT','CB'])for(const phase of ['Launch','Ends Today']){
  const asset=p.assets.find(a=>a.placement===placement&&a.phase===phase&&a.viewport==='Mobile')!;
  const roots=[];for(let v=0;v<3;v++){const root={children:[]} as any;await compact(root,p,asset,v);roots.push(root);}
  expect(new Set(roots.map(serialize)).size).toBe(3);
  for(const root of roots){const copy=text(root);expect(copy).toContain('CHILLY20');expect(copy).toContain('10/2 - 10/5');expect(copy).toContain('20%');if(phase==='Ends Today')expect(copy).toContain('Ends Today');if(placement==='CB')expect(copy).toContain(p.fields.cta);}
 }
});
it('renders three CPLP treatments for desktop and mobile without relying on different colors',async()=>{
 const p=planCampaign(readDraft(brief));for(const s of p.styles)s.accent='Orange';
 for(const [w,h] of [[375,160],[1440,480]]){
  const roots=[];for(let v=0;v<3;v++){const root={children:[]} as any;await categoryTile(root,p,"Women's Clothing",v,w,h);roots.push(root);}
  expect(new Set(roots.map(serialize)).size).toBe(3);expect(serialize(roots[1])).toContain('IMAGE');
  for(const root of roots){expect(text(root)).toContain("Women's Clothing");expect(root.children[0].width).toBe(w);expect(root.children[0].height).toBe(h);}
 }
});
it('renders distinct badge groupings at card and standalone widths while retaining code and dates',async()=>{
 const p=planCampaign(readDraft(brief));for(const s of p.styles)s.accent='Orange';
 for(const width of [160,335,375,632]){
  const roots=[];for(let v=0;v<3;v++){const root={children:[]} as any;await badgeFrame(root,p,width,96,v);roots.push(root);}
  expect(new Set(roots.map(serialize)).size).toBe(3);for(const root of roots){expect(text(root)).toContain('CHILLY20');expect(text(root)).toContain('10/2 - 10/5');}
 }
});
