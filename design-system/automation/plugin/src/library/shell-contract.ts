/** Native reference nodes are used once to install local, editable template masters. */
export const SHELL_REVISION='1';
export const SHELL_PAGE='SAC Library / Campaign shells v'+SHELL_REVISION;
export const SOURCES={
 device:{id:'269:73319',name:'Device Frame',type:'GROUP'},
 status:{id:'269:73424',name:'Header',type:'FRAME'},
 card:{id:'269:76376',name:'PLI',type:'FRAME'},
 details:{id:'269:73351',name:'Buy Box',type:'FRAME'},
 filters:{id:'269:76372',name:'Filter & Sort',type:'INSTANCE'},
 emailHeader:{id:'269:77515',name:'HEADER',type:'FRAME'},
 emailFooter:{id:'269:77569',name:'Footer',type:'FRAME'},
 emailBanner:{id:'269:77522',name:'Email TB',type:'FRAME'},
 product1:{id:'269:77543',name:'Product Image',type:'FRAME'},
 product2:{id:'269:77549',name:'Product Image',type:'FRAME'},
 product3:{id:'269:77555',name:'Product Image',type:'FRAME'},
 product4:{id:'269:77561',name:'Product Image',type:'FRAME'},
} as const;
export type SourceKey=keyof typeof SOURCES;
export const SHELL_SLOTS={
 Home:['campaign.gt','campaign.hero','campaign.cb','campaign.categories','merchandise'],
 CPLP:['campaign.gt','campaign.hero','campaign.cb','category.navigation','campaign.categories','merchandise'],
 PLP:['campaign.gt','listing.heading','merchandise'],
 PDP:['campaign.gt','merchandise','product.details'],
 Email:['campaign.top-banner','campaign.hero','campaign.modules'],
} as const;
export type ShellKind=keyof typeof SHELL_SLOTS;
export const shellName=(kind:ShellKind,width:number)=>`SC/v1/Shell/${kind}/${width}`;
export const slotName=(name:string)=>'Slot / '+name;
export function exactSlot<T extends {name:string}>(nodes:T[],name:string):T{
 const matches=nodes.filter(n=>n.name===slotName(name));
 if(matches.length!==1)throw Error(`Shell slot ${name}: expected exactly one, found ${matches.length}.`);
 return matches[0];
}
