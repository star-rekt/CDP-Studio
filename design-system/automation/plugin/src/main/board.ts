import {boardGroups,sectionMetrics,rowBottom} from '../campaign/board';
import type {Plan,Asset} from '../campaign/planner';
import {C,paint,frame,label} from './canvas';
export type BoardDestination={nodeId:string;name:string};

export async function renderBoard(page:PageNode,plan:Plan,render:(parent:SectionNode,a:Asset,v:number)=>Promise<FrameNode>){
 const destinations:BoardDestination[]=[];let sectionY=660;
 for(const group of boardGroups(plan.assets)){
  const metrics=sectionMetrics(group.assets),section=figma.createSection();page.appendChild(section);
  section.name=group.title;section.x=0;section.y=sectionY;section.fills=[paint('#E9DFD1')];
  destinations.push({nodeId:section.id,name:group.title});
  const head=frame(section,'Direction labels',metrics.width-80,76);head.x=40;head.y=24;head.fills=[];
  for(let v=0;v<3;v++){const t=label(head,'Direction '+(v+1),plan.alternatives[v],metrics.columnWidth,24,'Bold');t.x=v*(metrics.columnWidth+metrics.gap);}
  let y=120;
  for(const a of group.assets){const heights:number[]=[];
   for(let v=0;v<3;v++){
    const node=await render(section,a,v);node.x=metrics.columnX(v);node.y=y;heights.push(node.height);
   }
   y=rowBottom(y,heights);
  }
  section.resizeWithoutConstraints(metrics.width,y);section.x=0;section.y=sectionY;sectionY+=section.height+180;
 }
 return {destinations,nextY:sectionY};
}
export function boardIndex(page:PageNode,plan:Plan,destinations:BoardDestination[]){
 const n=frame(page,'START HERE · Campaign navigation',1500,1,true);n.x=0;n.y=0;
 n.paddingLeft=n.paddingRight=n.paddingTop=n.paddingBottom=28;n.itemSpacing=14;n.fills=[paint(C.white)];
 label(n,'Campaign title',plan.fields.name+' · Three design directions',1444,32,'ExtraBold');
 label(n,'How to read this board','Sections separate mobile screens, Global Text (GT), site exports, email and social. Each row compares the same output across three directions. Select a link below, or use the plugin’s jump buttons.',1444,20);
 const links=frame(n,'Section links',1444,1,true);links.fills=[];links.layoutMode='HORIZONTAL';links.primaryAxisSizingMode='FIXED';links.counterAxisSizingMode='AUTO';links.layoutWrap='WRAP';links.itemSpacing=24;links.counterAxisSpacing=12;
 for(const d of destinations){const t=label(links,d.name,d.name,440,18,'Bold');t.hyperlink={type:'NODE',value:d.nodeId};}
 label(n,'Shared system parts','Shared within each direction: brand logos, reference-based interface shells and PLP/PDP badge treatments. Campaign slots vary; fixed navigation and controls stay consistent. Product imagery remains an input; preview screens are not export assets.',1444,16);
 return n;
}
