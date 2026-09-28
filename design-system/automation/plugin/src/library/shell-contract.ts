/** Native reference nodes are used once to install local, editable template masters. */
export const SHELL_REVISION='1';
export const SHELL_PAGE='SAC Library / Campaign shells v'+SHELL_REVISION;

/** Published keys for the installed shell masters, so a subscribed file can import them
 *  without the Planogram reference page being present. */
export const SHELL_KEYS:Record<string,string>={
 'SC/v1/Shell/Part/Device':'921dfe6ba7e2326f3780446273d6b23205dbc197',
 'SC/v1/Shell/Part/Status':'d1616ab224793abc90861d8fda953f7fcf0a8398',
 'SC/v1/Shell/Part/Product1':'64a6d1f3946f30641d3eaddec9ee1be3bc3bfbb1',
 'SC/v1/Shell/Part/Product2':'fd9794049ee50db6a16b664b9d802c657fda172d',
 'SC/v1/Shell/Part/Product3':'232622d0f9a4be583ce0270f71b0deff0954ee0a',
 'SC/v1/Shell/Part/Product4':'bc2c250bb218f6067cb6bfebe501ffa0b56b8e26',
 'SC/v1/Shell/Part/ProductCard':'92759c6da3cc8d6a848ab515e389f009e942475f',
 'SC/v1/Shell/Part/ProductDetails':'7e00862550cb5e2f25d46057d9e3842735be5064',
 'SC/v1/Shell/Part/Filters':'c86ed5e134a44af549955afff4ec5e7f12fe12d5',
 'SC/v1/Shell/Part/EmailHeader1200':'65f415d5afcbd263f62fccaf8ac806501c5e3cab',
 'SC/v1/Shell/Part/EmailFooter1200':'8b15107f7ee5c46f006d3acb3248005700fe8421',
 'SC/v1/Shell/Part/EmailHeader375':'e2d68fd36ec1d976acb6011dd3785ebc116b75e4',
 'SC/v1/Shell/Part/EmailFooter375':'460a77575392fa7d7a4c827aa3828a5a3a413f03',
 'SC/v1/Shell/Part/EmailBanner375':'e9f8c774a4fb61b707c7c64d423ae600aef31fe7',
 'SC/v1/Shell/Part/EmailBanner1200':'67b3f7cc8947688cbf92804ba85c4bd3e5648e24',
 'SC/v1/Shell/Home/375':'f9d65e023d53090ba43540d15cfe357538b91503',
 'SC/v1/Shell/CPLP/375':'e4246e939cd257040e89a6bcfba58229cf90c37b',
 'SC/v1/Shell/PLP/375':'b40c9017a9e6add1616649e64a79eaa3f2ec1dbe',
 'SC/v1/Shell/PDP/375':'dd687c83d3dc0835618b5b3c783be4a1ae32a765',
 'SC/v1/Shell/Email/375':'19e2f6ce54ac3c542eb266df8dd6e75f04e75467',
 'SC/v1/Shell/Email/1200':'44059be241cc0a41f9a7615009b202840fb979bf',
};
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
