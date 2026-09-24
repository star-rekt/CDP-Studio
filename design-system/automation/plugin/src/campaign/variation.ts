/** Seeded, constrained composition choices. Content and requirements are never randomized. */
export type StyleSpec={name:string;layout:'split'|'stack'|'poster';mirror:boolean;imageShare:number;columns:2|3;gap:24|32|40;inset:number;accent:'Orange'|'Green';circle:string;line:string;backing:string;imageId:string;coupon:'Inline'|'Stacked';urgency:'OrangeRibbon'|'GreenRibbon'|'PlainInk';cta:'Ink'|'Orange';};
export type Box={x:number;y:number;width:number;height:number};
export const GRAPHICS={
 circles:['Graphic/Circle/circle-1','Graphic/Circle/circle-2','Graphic/Circle/circle-3'],
 lines:['Graphic/Underline/line-1','Graphic/Underline/line-2','Graphic/Underline/line-3','Graphic/Underline/line-4','Graphic/Underline/line-5','Graphic/Brush/brush-strip'],
 backings:['Graphic/Paper/torn-paper-wide','Graphic/Paper/torn-paper-tall','Graphic/Contour/Step-3','Graphic/Contour/Step-6','Graphic/Contour/Arch-3','Graphic/Contour/Arch-6'],
} as const;
export function hashSeed(value:string){let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return h>>>0;}
function random(seed:string){let state=hashSeed(seed);return()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
export function styleSet(seed:string,imageId:string,matchingIds:string[],varyImages:boolean):StyleSpec[]{
 const r=random(seed),pick=<T>(items:readonly T[]):T=>items[Math.floor(r()*items.length)];
 const imagePool=matchingIds.filter(id=>id!==imageId),offset=Math.floor(r()*Math.max(1,imagePool.length));
 return (['split','stack','poster'] as const).map((layout,i)=>{
  const mirror=r()>.5,accent=pick(['Orange','Green'] as const);
  return {name:`${i+1} · ${layout==='split'?'Editorial split':layout==='stack'?'Photo band':'Graphic poster'} · ${mirror?'reverse':'forward'}`,layout,mirror,imageShare:pick(layout==='split'?[.44,.48,.52]:layout==='stack'?[.28,.34,.4]:[.24,.28,.32]),columns:pick([2,3] as const),gap:pick([24,32,40] as const),inset:pick([.035,.045,.055]),accent,circle:pick(GRAPHICS.circles),line:pick(GRAPHICS.lines),backing:pick(GRAPHICS.backings),imageId:!imageId?'':varyImages&&i>0&&imagePool.length?imagePool[(offset+i-1)%imagePool.length]:imageId,coupon:i===2?'Stacked':'Inline',urgency:i===0?'PlainInk':accent==='Green'?'GreenRibbon':'OrangeRibbon',cta:i===2?'Orange':'Ink'};
 });
}
/** Exact regions consumed by the renderer; related copy flows within message. */
export function heroRegions(style:StyleSpec,w:number,h:number):{message:Box;photos:(Box&{shape:'Rounded'|'Stepped'})[]}{
 const mobile=w<600,story=!mobile&&h/w>1.6,pad=mobile?20:story?100:Math.round(w*style.inset),gap=mobile?20:style.gap,inner=w-pad*2,avail=h-pad*2;
 const photo=(x:number,y:number,width:number,height:number,shape:'Rounded'|'Stepped'='Rounded')=>({x,y,width,height,shape});
 if(mobile){
  const ph=Math.min(style.layout==='poster'?150:220,h*.28),mh=avail-ph-gap;
  const photoFirst=style.layout==='stack';
  return {message:{x:pad,y:photoFirst?pad+ph+gap:pad,width:inner,height:mh},photos:[photo(pad,photoFirst?pad:pad+mh+gap,inner,ph,photoFirst?'Stepped':'Rounded')]};
 }
 if(style.layout==='split'&&!story){const pw=(inner-gap)*style.imageShare,mw=inner-pw-gap,px=style.mirror?pad:pad+mw+gap,mx=style.mirror?pad+pw+gap:pad,top=(avail-gap)*.61,bh=avail-top-gap;return {message:{x:mx,y:pad,width:mw,height:avail},photos:[photo(px,pad,pw,top),photo(px,pad+top+gap,(pw-gap)/2,bh),photo(px+(pw+gap)/2,pad+top+gap,(pw-gap)/2,bh)]};}
 const ph=(avail-gap)*style.imageShare,mh=avail-ph-gap,reverse=style.layout==='stack'&&style.mirror,py=reverse?pad:pad+mh+gap,my=reverse?pad+ph+gap:pad;
 return {message:{x:pad,y:my,width:inner,height:mh},photos:style.layout==='stack'?[photo(pad,py,inner,ph,'Stepped')]:[photo(pad,py,(inner-gap)/2,ph),photo(pad+(inner+gap)/2,py,(inner-gap)/2,ph)]};
}
export function compactBoxes(style:StyleSpec,w:number,h:number){
 const pad=24,gap=24,usable=w-2*pad-2*gap;
 const widths={offer:usable*.45,coupon:usable*.28,cta:usable*.27};
 const order=style.layout==='poster'?['coupon','offer','cta'] as const:style.mirror?['cta','offer','coupon'] as const:['offer','coupon','cta'] as const;
 const boxes={} as Record<'offer'|'coupon'|'cta',Box>;let x=pad;
 for(const key of order){boxes[key]={x,y:pad,width:widths[key],height:h-2*pad};x+=widths[key]+gap;}
 return boxes;
}

/** Surface roles are brand-grounded; interface shells stay white. Never a black canvas. */
export function campaignSurface(style:Pick<StyleSpec,'layout'|'accent'>){return style.layout==='split'?'#F5EBDF':style.layout==='stack'?'#FFFFFF':style.accent==='Green'?'#79AC41':'#F14222';}
