async function createFoundationDocumentation(defs) {
  const name='SAC DS · 01 Foundations';
  const existing=figma.root.children.find(p=>p.name===name);
  if(existing){await figma.setCurrentPageAsync(existing);return {pageId:existing.id,alreadyExists:true};}
  const vars=await figma.variables.getLocalVariablesAsync();
  const vm=Object.fromEntries(vars.filter(v=>v.variableCollectionId==='VariableCollectionId:157:2'||v.variableCollectionId==='VariableCollectionId:157:3').map(v=>[v.name,v]));
  const allstyles=await figma.getLocalTextStylesAsync();
  const styles=Object.fromEntries(allstyles.filter(s=>s.name.startsWith('SAC v1/')).map(s=>[s.name.slice(7),s]));
  await Promise.all([...new Map(defs.map(d=>[d.family+'/'+d.style,{family:d.family,style:d.style}])).values()].map(f=>figma.loadFontAsync(f)));
  const page=figma.createPage();page.name=name;await figma.setCurrentPageAsync(page);
  const ids=[page.id];const boards={};
  function keep(n){ids.push(n.id);return n;}
  function fill(key){return [figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',vm[key])];}
  function gap(n,v){n.setBoundVariable('itemSpacing',vm['spacing/'+v]);}
  function pad(n,v){for(const side of ['Top','Bottom','Left','Right'])n.setBoundVariable('padding'+side,vm['spacing/'+v]);}
  function stack(parent,name,direction='VERTICAL',width=1312,spacing=24){
    const n=keep(figma.createFrame());n.name=name;n.layoutMode=direction;n.fills=[];n.primaryAxisSizingMode='AUTO';n.counterAxisSizingMode='FIXED';n.resize(width,1);gap(n,spacing);parent.appendChild(n);n.layoutSizingHorizontal='FIXED';n.layoutSizingVertical='HUG';return n;
  }
  async function text(parent,content,style='Documentation/Body',width=1312,color='text/ink'){
    const n=keep(figma.createText());n.name=content.slice(0,65);await n.setTextStyleIdAsync(styles[style].id);n.characters=content;n.resize(width,1);n.textAutoResize='HEIGHT';n.fills=fill(color);parent.appendChild(n);n.layoutSizingHorizontal='FIXED';n.layoutSizingVertical='HUG';return n;
  }
  async function heading(parent,num,title,description){
    await text(parent,'SAC DESIGN SYSTEM / FOUNDATIONS v0.1 / '+num,'Documentation/Label');
    await text(parent,title,'Documentation/Title');await text(parent,description);
  }
  async function board(key,x,title,description){
    const n=stack(page,key,'VERTICAL',1440,32);n.x=x;n.y=160;pad(n,64);n.fills=fill('surface/cream');boards[key]=n.id;
    await heading(n,'0'+(Object.keys(boards).length),title,description);return n;
  }
  async function swatch(parent,label,key,hex,width=640,height=160){
    const c=stack(parent,label,'VERTICAL',width,12);const rect=keep(figma.createRectangle());rect.name=label+' / color';rect.resize(width,height);rect.fills=fill('color/'+key);c.appendChild(rect);
    await text(c,label,'Documentation/Heading',width);await text(c,hex+'  ·  color/'+key,'Documentation/Label',width);return c;
  }
  const color=await board('01 · Color',160,'The SAC palette','Brand colors are sourced from SAC Style Guide 2. Roles below make them reusable without prescribing a single campaign look.');
  await text(color,'Primary colors','Documentation/Heading');
  const primary=stack(color,'Primary palette','HORIZONTAL',1312,32);
  await swatch(primary,'Orange','orange','#F14222');await swatch(primary,'Cream','cream','#F5EBDF');
  await text(color,'Secondary colors','Documentation/Heading');
  const secondary=stack(color,'Secondary palette','HORIZONTAL',1312,32);
  await swatch(secondary,'Green','green','#79AC41',416,120);await swatch(secondary,'Deep red','red','#64160A',416,120);await swatch(secondary,'Blue','blue','#31385C',416,120);
  const utility=stack(color,'Utility palette','HORIZONTAL',1312,32);
  await swatch(utility,'Ink / baseline neutral','ink','#101010',640,56);await swatch(utility,'White / utility','white','#FFFFFF',640,56);
  await text(color,'How roles work','Documentation/Heading');
  await text(color,'Primitive color → semantic role → component fill. Start with cream or photography as the field, then choose an intentional accent. Secondary colors are available for future directions; they are not mandatory in every composition.');
  await text(color,'Text pairing: ink on cream, orange or green; cream/white on dark fields. Color alone must not carry meaning. Check text against the actual image crop.');
  await text(color,'5 brand colors · 2 utility neutrals · 2 variable collections · 1 mode per collection','Documentation/Label');

  const type=await board('02 · Typography',1760,'Two voices. One hierarchy.','Quiet Sans follows the campaign references and email guidance. Sofia Pro follows the SAC site guide. This is a draft type scale for artwork and component design, not production CSS sizing.');
  for(const d of defs.filter(d=>!d.name.startsWith('Documentation'))){
    const row=stack(type,d.name+' specimen','HORIZONTAL',1312,32);
    const caption=stack(row,d.name+' details','VERTICAL',320,8);
    await text(caption,d.name,'Documentation/Heading',320);
    await text(caption,d.family+' '+d.style+'\n'+d.size+' px / '+d.lineHeight+' px leading','Documentation/Body',320);
    const sample=d.name.startsWith('Display')?'Quiet Sans':d.name==='Eyebrow'?'THE GREAT OUTSIDE':d.name==='CTA'?'Explore The Details':d.name==='Heading'?'A Clear Hierarchy':'Easy to read. Room to breathe.\nBuilt for the next adventure.';
    await text(row,sample,d.name,960);
  }
  await text(type,'Use the hierarchy; keep the content editable. Display carries the offer. Body carries detail. Eyebrows and CTAs provide structure. Define smaller format variants instead of shrinking an entire layout.');
  await text(type,'Seven content styles + four documentation styles. Font families are grounded; sizes and leading remain adjustable.','Documentation/Label');

  const spacing=await board('03 · Spacing and corners',3360,'Rhythm, not rigidity.','A proposed scale gives components consistent spacing. Values can evolve after component review. These are system starting values, not restrictions on exploration.');
  await text(spacing,'Spacing scale / actual pixel widths','Documentation/Heading');
  const spaces=stack(spacing,'Spacing scale','VERTICAL',1312,12);
  for(const n of [0,4,8,12,16,24,32,48,64,80]){
    const row=stack(spaces,'spacing/'+n,'HORIZONTAL',1312,24);row.counterAxisAlignItems='CENTER';
    await text(row,n+' px','Documentation/Label',100);
    if(n){const bar=keep(figma.createRectangle());bar.name='Measured '+n+' px';bar.resize(n,20);bar.fills=fill('accent/orange');row.appendChild(bar);}
    await text(row,n<=8?'Fine detail':n<=24?'Within a component':n<=48?'Between related modules':'Section breathing room','Documentation/Body',900);
  }
  await text(spacing,'Corner scale','Documentation/Heading');
  const corners=stack(spacing,'Corner specimens','HORIZONTAL',1312,32);
  for(const n of [0,8,16]){
    const c=stack(corners,'corner/'+n,'VERTICAL',416,12);const rect=keep(figma.createRectangle());rect.name='Radius '+n;rect.resize(416,144);rect.fills=fill('surface/ink');for(const corner of ['topLeftRadius','topRightRadius','bottomLeftRadius','bottomRightRadius'])rect.setBoundVariable(corner,vm['corner/'+n]);c.appendChild(rect);await text(c,n+' px · '+(n===0?'Sharp graphic':n===8?'Compact element':'Image container'),'Documentation/Body',416);
  }
  await text(spacing,'Auto-layout owns content rhythm. Image crops and expressive vectors can use intentional geometry. Avoid using one corner value indiscriminately across every element.');

  const rules=await board('04 · Usage and extension',4960,'A foundation that can grow.','Use this system to maintain SAC character while making room for new references, layouts and graphic ideas. The three initial layout families are a vocabulary, not a closed set.');
  for(const [title,body] of [
    ['01 / Keep recognizable','Typography, brand palette, logo integrity, readable offer hierarchy and deliberate photography remain shared across directions.'],
    ['02 / Leave room to explore','Composition, scale contrast, image crop, mask geometry, graphic rhythm and negative space are creative controls. A different arrangement can be a better iteration than a different color.'],
    ['03 / Use reference imagery intentionally','Choose pursuit and season first. Keep a focal point and enough image area to read the activity. Store source identity and crop intent with the image component.'],
    ['04 / Build graphic families','Start from the SAC gallery’s arrows, circles, lines and textures. Keep vectors editable. Record stroke character, density and placement rules so future graphics belong to the same visual language.'],
    ['05 / Add references when useful','Record the source URL, useful pattern, applicable formats and new controls it introduces. Trial the addition as a component or layout variant before treating it as a system standard.'],
    ['06 / Build before generating','Next: reusable CTA, offer, urgency, imagery and graphic components; then tiles, badges, email modules and layout templates. Campaign mockups wait until the system is reviewed.']
  ]){const section=stack(rules,title,'VERTICAL',1312,12);await text(section,title,'Documentation/Heading');await text(section,body);}
  await text(rules,'Grounding: SAC Style Guide 2 · SAC Sale Generator baseline · Wk35–36 bump · Wk33 bump · Secret Sale exports · SAC image/graphics gallery','Documentation/Label');
  await text(rules,'Status: foundations draft. Components and reusable layout templates are the next system stages. Nothing is published.','Documentation/Body');
  figma.viewport.scrollAndZoomIntoView([color]);
  return {pageId:page.id,boards,createdNodeIds:ids};
}
