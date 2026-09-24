/* SAC graphics: source vectors + bounded procedural extensions. Native Figma API.
   Requires offer-amount.js for the shared foundation context. */
const GRAPHIC_COLORS=['Ink','Cream','Orange','Green'];
async function graphicContext(figma) {
 const ctx=await offerAmountContext(figma);
 const collections=await figma.variables.getLocalVariableCollectionsAsync();
 const semantics=collections.find(c=>c.id==='VariableCollectionId:157:3');
 const vars=await figma.variables.getLocalVariablesAsync();ctx.graphicVariables={};
 for(const tone of GRAPHIC_COLORS){const name='graphic/'+tone.toLowerCase();let v=vars.find(v=>v.name===name&&v.variableCollectionId===semantics.id);
 if(!v){v=figma.variables.createVariable(name,semantics,'COLOR');const primitive=vars.find(v=>v.name==='color/'+tone.toLowerCase());v.setValueForMode(semantics.defaultModeId,{type:'VARIABLE_ALIAS',id:primitive.id});v.scopes=['SHAPE_FILL','FRAME_FILL','STROKE_COLOR'];v.setVariableCodeSyntax('WEB','var(--sac-'+name.replace('/','-')+')');}ctx.graphicVariables[tone]=v;}
 ctx.graphicPaint=tone=>figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',ctx.graphicVariables[tone]);
 return ctx;
}
function paintGraphic(ctx,root,tone) {
 const nodes=[root,...('findAll'in root?root.findAll():[])];
 for(const n of nodes)for(const field of ['fills','strokes'])if(field in n&&Array.isArray(n[field]))n[field]=n[field].map(p=>p.type==='SOLID'?{...p,color:ctx.graphicPaint(tone).color,boundVariables:ctx.graphicPaint(tone).boundVariables}:p);
}
function createGraphicInstance(set,{color='Ink',width,rotation=0}={}) {
 const master=set.children.find(c=>c.variantProperties.Color===color);
 if(!master)throw Error('Unsupported graphic color: '+color);
 const node=master.createInstance();if(width!==undefined){if(!(width>0&&Number.isFinite(width)))throw Error('width must be positive');node.rescale(width/node.width);}node.rotation=rotation;return node;
}
function outlineEchoPaths({shape='Step',count=5,inset=12,width=360,height=280}={}) {
 if(!['Step','Arch'].includes(shape)||!Number.isInteger(count)||count<3||count>8||inset<8||inset>20)throw Error('Unsupported outline parameters');
 if(Math.min(width,height)<=2*(count-1)*inset+32)throw Error('Contours would collapse');
 const result=[];for(let i=0;i<count;i++){const x=i*inset,y=i*inset,w=width-2*x,h=height-2*y;
 const d=shape==='Step'?`M ${x} ${y} L ${x+w*.6} ${y} L ${x+w*.6} ${y+h*.22} L ${x+w} ${y+h*.22} L ${x+w} ${y+h} L ${x+w*.3} ${y+h} L ${x+w*.3} ${y+h*.68} L ${x} ${y+h*.68} Z`:
 `M ${x} ${y+h} L ${x} ${y+h*.5} C ${x} ${y-h*.16} ${x+w} ${y-h*.16} ${x+w} ${y+h*.5} L ${x+w} ${y+h} Z`;
 result.push({windingRule:'NONZERO',data:d});}return result;
}
async function buildGraphics(ctx,page,assets,maskSource,topoBase64) {
 const {figma,layout}=ctx;const sets=[];
 async function finish(base,name,description,axes=['Ink','Cream','Orange','Green']) {
  const variants=[];for(const color of axes){const c=variants.length?base.clone():base;c.name='Color='+color;paintGraphic(ctx,c,color);variants.push(c);}
  const set=figma.combineAsVariants(variants,page);set.name=name;set.description=description;set.fills=[];set.strokes=[];
  const w=Math.max(...variants.map(c=>c.width))+48,h=Math.max(...variants.map(c=>c.height))+48;
  variants.forEach((c,i)=>{c.x=24+(i%2)*w;c.y=24+Math.floor(i/2)*h;});set.resizeWithoutConstraints(w*2+24,h*2+24);
  set.x=5100+(sets.length%4)*900;set.y=80+Math.floor(sets.length/4)*900;sets.push(set);return set;
 }
 for(const asset of assets){const name='SC/v1/Graphic/'+asset.family+'/'+asset.slug;let existing=page.findOne(n=>n.type==='COMPONENT_SET'&&n.name===name);if(existing){sets.push(existing);continue;}
  const base=layout(figma.createComponent());const art=figma.createNodeFromSvg(asset.svg);art.name='Editable source paths';art.fills=[];art.rescale(240/Math.max(art.width,art.height));base.appendChild(art);
  await finish(base,name,'Source-preserving vector from SAC Image Gallery '+asset.id+'. '+(asset.family==='Arrow'?'Role: direct attention toward an explicit target; never point outside the intended focal area.':asset.family==='Circle'?'Role: enclose and emphasize a label without crossing glyphs.':asset.family==='Underline'?'Role: emphasize a phrase below its baseline; preserve a readable gap.':asset.family==='Paper'?'Role: contain or separate a content group; maintain inset clear space.':asset.family==='Burst'?'Role: urgency or a single focal accent; use sparingly.':'Role: highlight backing or divider; avoid competing with offer text.')+' Four semantic color variants. Proportional resize preserves gesture; use rotation as an instance transform.');
 }
 // A new contour family, explicitly distinguished from preserved source art.
 for(const shape of ['Step','Arch'])for(const count of [3,6]){
  const name='SC/v1/Graphic/Contour/'+shape+'-'+count;const existing=page.findOne(n=>n.type==='COMPONENT_SET'&&n.name===name);if(existing){sets.push(existing);continue;}
  const base=layout(figma.createComponent());const group=figma.createFrame();group.name='Editable contour paths';group.resize(360,280);group.fills=[];group.clipsContent=false;base.appendChild(group);
  for(const [i,path]of outlineEchoPaths({shape,count}).entries()){const v=figma.createVector();v.name='Contour '+(i+1);v.vectorPaths=[path];v.fills=[];v.strokes=[ctx.graphicPaint('Ink')];v.strokeWeight=2;group.appendChild(v);v.constraints={horizontal:'SCALE',vertical:'SCALE'};}
  await finish(base,name,'New procedural extension of stepped-mask and nested-line reference language; not an extracted original. Role: frame a subject or establish directional rhythm. Shape '+shape+', '+count+' contours. Generator supports 3–8 contours and 8–20px inset; geometry must not collapse. Fixed 2px source stroke scales proportionally.');
 }
 let mask=page.findOne(n=>n.type==='COMPONENT_SET'&&n.name==='SC/v1/Image/SteppedWindow');
 if(!mask){const source=await figma.getNodeByIdAsync('140:871');const photo=source?.fills?.find(f=>f.type==='IMAGE');if(!photo)throw Error('Reference test photograph missing');
  const variants=[];for(const Outline of ['None','Green','Orange']){const c=layout(figma.createComponent());c.name='Outline='+Outline;
   const art=figma.createFrame();art.name='Window geometry';art.resize(maskSource.width,maskSource.height);art.fills=[];art.clipsContent=false;c.appendChild(art);
   const v=figma.createVector();v.name='Photo fill · replace image or crop';v.vectorPaths=maskSource.vectorPaths;v.fills=[{type:'IMAGE',imageHash:photo.imageHash,scaleMode:'FILL'}];v.strokes=[];art.appendChild(v);
   const outline=figma.createVector();outline.name='Outline';outline.vectorPaths=maskSource.outlinePaths;outline.fills=[];outline.strokes=[ctx.graphicPaint(Outline==='Orange'?'Orange':'Green')];outline.strokeWeight=7;outline.visible=Outline!=='None';art.appendChild(outline);
   art.rescale(320/maskSource.width);variants.push(c);}
  mask=figma.combineAsVariants(variants,page);mask.name='SC/v1/Image/SteppedWindow';mask.description='Exact editable CHILLY20 mask paths from 14:2212/14:2213. Replace Photo fill image/crop through Plugin API. Outline None/Green/Orange. Keep subject clear of the stepped edge and reserve the opposing space for message content. Fixed 7px source outline scales with original geometry.';mask.fills=[];mask.strokes=[];
  variants.forEach((c,i)=>{c.x=24+i*380;c.y=24;});mask.resizeWithoutConstraints(1140,400);mask.x=5100;mask.y=7300;
 }
 let texture=page.findOne(n=>n.type==='COMPONENT_SET'&&n.name==='SC/v1/Texture/Topo');
 if(!texture){const hash=figma.createImage(figma.base64Decode(topoBase64)).hash;const variants=[];
  for(const Strength of ['Subtle','Full']){const c=layout(figma.createComponent());c.name='Strength='+Strength;const r=figma.createRectangle();r.name='Original brand-guide raster';r.resize(320,240);r.fills=[{type:'IMAGE',imageHash:hash,scaleMode:'FILL'}];r.opacity=Strength==='Subtle'?.16:1;c.appendChild(r);variants.push(c);}
  texture=figma.combineAsVariants(variants,page);texture.name='SC/v1/Texture/Topo';texture.description='Original SAC Style Guide 2/Topo.png, raster texture (not an editable vector). Strength Subtle 16% / Full 100%; background support only. Avoid obscuring copy or key image detail.';texture.fills=[];texture.strokes=[];variants.forEach((c,i)=>{c.x=24+i*380;c.y=24;});texture.resizeWithoutConstraints(760,300);texture.x=6400;texture.y=7300;
 }
 return {sets,mask,texture};
}
async function graphicReview(ctx,page,library,assets) {
 const {figma,layout,text,paint}=ctx;const boards=[];
 const find=slug=>library.sets.find(s=>s.name.endsWith('/'+slug));
 async function board(name,x,y,title,subtitle){const existing=page.findOne(n=>n.name===name);if(existing){boards.push(existing);return null;}
  const b=layout(figma.createFrame(),{direction:'VERTICAL',padding:48,gap:32});b.name=name;b.x=x;b.y=y;b.fills=[paint('surface/cream')];b.appendChild(await text('Title',title,'Documentation/Title'));const t=await text('Purpose',subtitle,'Documentation/Body');t.resize(1344,1);t.textAutoResize='HEIGHT';b.appendChild(t);t.layoutSizingHorizontal='FIXED';t.layoutSizingVertical='HUG';boards.push(b);return b;}
 async function card(parent,name,art,tone='Ink'){const c=layout(figma.createFrame(),{direction:'VERTICAL',padding:24,gap:16});c.name=name;c.fills=[paint(tone==='Cream'?'surface/ink':'surface/cream')];c.resize(320,270);c.primaryAxisSizingMode='FIXED';c.counterAxisSizingMode='FIXED';parent.appendChild(c);const label=await text('Label',name,'Documentation/Label',tone);c.appendChild(label);const stage=layout(figma.createFrame());stage.name='Graphic specimen';stage.resize(272,196);stage.primaryAxisSizingMode='FIXED';stage.counterAxisSizingMode='FIXED';stage.primaryAxisAlignItems='CENTER';stage.counterAxisAlignItems='CENTER';c.appendChild(stage);stage.appendChild(art);if(art.width>250||art.height>180)art.rescale(Math.min(250/art.width,180/art.height));return c;}
 let b=await board('01 · Source graphic vocabulary',80,80,'Graphic vocabulary','21 original vector shapes from the SAC gallery. Preserve the gesture; assign each mark a clear role. Color, scale and rotation are independent from the source shape.');
 if(b){for(let i=0;i<assets.length;i+=4){const row=layout(figma.createFrame(),{gap:16});row.name='Source specimens '+i;b.appendChild(row);for(const a of assets.slice(i,i+4))await card(row,a.slug,createGraphicInstance(find(a.slug)));}}
 b=await board('02 · Variation controls',1680,80,'A family, not a fixed decoration','Semantic colors, proportional scaling and bounded contour generation provide room to explore while preserving recognizable SAC character. Contours are new extensions grounded in the reference mask and line language.');
 if(b){let row=layout(figma.createFrame(),{gap:16});row.name='Semantic color choices';b.appendChild(row);for(const color of GRAPHIC_COLORS)await card(row,color,createGraphicInstance(find('arrow-07'),{color}),color==='Cream'?'Cream':'Ink');
 row=layout(figma.createFrame(),{gap:16});row.name='Generated contour family';b.appendChild(row);for(const slug of ['Step-3','Step-6','Arch-3','Arch-6'])await card(row,slug,createGraphicInstance(find(slug),{color:'Orange'}));
 row=layout(figma.createFrame(),{gap:16});row.name='Scale and direction';b.appendChild(row);for(const [width,rotation]of [[80,0],[160,-20],[220,20]])await card(row,width+'px / '+rotation+'°',createGraphicInstance(find('arrow-02'),{color:'Green',width,rotation}));}
 b=await board('03 · Image windows and texture',1680,1480,'Shape the image relationship','Exact CHILLY20 stepped window with three outline treatments. The image fill stays replaceable. Use texture to establish atmosphere behind content; let the subject remain the focal point.');
 if(b){let row=layout(figma.createFrame(),{gap:16});row.name='Photo window treatments';b.appendChild(row);for(const master of library.mask.children)await card(row,master.name,master.createInstance());
 row=layout(figma.createFrame(),{gap:16});row.name='Texture strength';b.appendChild(row);for(const master of library.texture.children)await card(row,master.name,master.createInstance());}
 b=await board('04 · Semantic relationships',3280,80,'Graphics with a job','These are component relationship studies, not campaign layouts. The relation graph records what each graphic points to, encloses, separates or frames, so generation can preserve meaning while changing composition.');
 if(b){
  const stages=layout(figma.createFrame(),{gap:24});stages.name='Relationship studies';b.appendChild(stages);
  for(const mode of ['Direct attention','Enclose a focus','Frame a subject']){
   const c=layout(figma.createFrame(),{direction:'VERTICAL',padding:24,gap:16});c.name=mode;c.fills=[paint('surface/cream')];stages.appendChild(c);c.appendChild(await text('Role',mode,'Documentation/Label'));
   const stage=figma.createFrame();stage.name=mode+' study';stage.resize(400,360);stage.fills=[];stage.clipsContent=false;c.appendChild(stage);
   if(mode==='Direct attention'){const target=figma.createEllipse();target.name='Target / focal subject';target.resize(80,80);target.x=270;target.y=50;target.fills=[ctx.graphicPaint('Orange')];stage.appendChild(target);const arrow=createGraphicInstance(find('arrow-02'),{width:200});arrow.name='Pointer / toward target';stage.appendChild(arrow);arrow.x=30;arrow.y=120;}
   if(mode==='Enclose a focus'){const circle=createGraphicInstance(find('circle-1'),{width:300,color:'Orange'});circle.name='Enclosure / emphasis';stage.appendChild(circle);circle.x=40;circle.y=80;const t=await text('Target / emphasized label','FOCUS','Documentation/Title');stage.appendChild(t);t.x=120;t.y=125;}
   if(mode==='Frame a subject'){const image=library.mask.children[1].createInstance();stage.appendChild(image);image.rescale(260/image.width);image.x=100;image.y=40;const path=createGraphicInstance(find('line-4'),{width:190,color:'Orange'});stage.appendChild(path);path.x=10;path.y=305;}
  }
  const principles=[['Hierarchy + emphasis','Choose one dominant subject; supporting graphics should lead toward it.'],['Contrast + figure–ground','Separate subject, copy and decoration through scale, value and clear silhouettes.'],['Balance + negative space','Balance visual weight across the composition; leave breathing room around focal content.'],['Rhythm + repetition + movement','Repeat a gesture with deliberate spacing; use direction and variation to guide the eye.'],['Alignment + proximity + common region','Group related elements and align their anchors. A containing shape implies a semantic group.'],['Unity + variety + proportion','Keep palette and gesture coherent while varying crop, scale, density and arrangement.'],['Closure + continuity + similarity','Use incomplete rings, flowing lines and shared treatments to make relationships easy to perceive.'],['Affordance + legibility + context','Reserve action cues for actions. Preserve copy readability and meaningful imagery at output size.']];
  for(const [title,body]of principles){b.appendChild(await text(title,title,'Documentation/Label'));const t=await text('Principle rule',body,'Documentation/Body');t.resize(1344,1);t.textAutoResize='HEIGHT';b.appendChild(t);t.layoutSizingVertical='HUG';}
 }
 figma.viewport.scrollAndZoomIntoView(boards);return boards;
}
if(typeof module!=='undefined')module.exports={graphicContext,paintGraphic,createGraphicInstance,outlineEchoPaths,buildGraphics,graphicReview};
