import type {Asset} from './planner';
export type BoardGroup={key:string;title:string;assets:Asset[]};
const groups=[
 ['screens','01 · Mobile screens · Home / CPLP / PLP / PDP'],
 ['gt','02 · Global Text (GT) · Launch / Ends Today · Desktop + Mobile'],
 ['site-desktop','03 · Site exports · Desktop'],
 ['site-mobile','04 · Site exports · Mobile'],
 ['email-desktop','05 · Email · Desktop'],
 ['email-mobile','06 · Email · Mobile'],
 ['social','07 · Paid social'],
] as const;
export function assetGroup(a:Asset):string{
 if(a.preview)return 'screens';
 if(a.channel==='Site'&&a.placement==='GT')return 'gt';
 if(a.channel==='Site')return a.viewport==='Mobile'?'site-mobile':'site-desktop';
 if(a.channel==='Email')return a.viewport==='Mobile'?'email-mobile':'email-desktop';
 return 'social';
}
/** Each output belongs to exactly one named section. Same asset compares across columns. */
export function boardGroups(assets:Asset[]):BoardGroup[]{
 return groups.map(([key,title])=>({key,title,assets:assets.filter(a=>assetGroup(a)===key)})).filter(g=>g.assets.length);
}
export function sectionMetrics(assets:Asset[]){
 const columnWidth=Math.max(...assets.map(a=>a.width)),gap=100,padding=40;
 return {columnWidth,gap,padding,width:padding*2+3*columnWidth+gap*2,columnX:(v:number)=>padding+v*(columnWidth+gap)};
}
export function rowBottom(y:number,heights:number[]){return y+Math.max(...heights)+100;}
