/**
 * SAC campaign composition helpers.
 * Paste the blocks you need into a use_figma `code` body. Calls are stateless, so each call
 * re-declares what it uses. Everything here is measured from published SC boards; the numbers
 * live in composition-grammar.json and are mirrored as CONST below for convenience.
 */

// ---- constants -------------------------------------------------------------------
const C = {
  cream:{r:0.961,g:0.922,b:0.875}, ink:{r:0.063,g:0.063,b:0.063},
  orange:{r:0.945,g:0.259,b:0.133}, green:{r:0.475,g:0.675,b:0.255},
  gold:{r:0.843,g:0.584,b:0.012}, white:{r:1,g:1,b:1}
};
const FORMAT = {                       // planner.ts:109 is the source of truth
  'HP Hero':[1440,920], 'GT':[1414,164], 'CB':[1414,239], 'CPLP Tile':[1440,480],
  'PLP Badging':[364,100], 'PDP Badging':[632,108], 'Email':[1200,826],
  'Affiliate':[1516,172],
  mobile:{'HP Hero':[375,680],'GT':[375,144],'CB':[375,200],'CPLP Tile':[375,160],'Badging':[375,96]},
  social:{Square:[1080,1080],Portrait:[1080,1350],Story:[1080,1920]}
};
const SAFE = { '1080x1080':[80,80], '1080x1350':[80,80], '1080x1920':[270,384] };
const RATIO = {                        // offer lockup, relative to numeral cap height
  A:{prefix:0.97, unit:0.605, suffix:0.296, code:0.155, prefixRotation:90, grain:true},
  B:{prefix:0.626, unit:0.648, suffix:0.287, code:0.153, prefixRotation:0, grain:false}
};
const GRAIN_HASH = '7dbc3dc80a1e4f867a69df68251d2bf81f7a3d36';   // DS Grunge texture

// ---- measurement -----------------------------------------------------------------
// ALWAYS use ink bounds for positioning, and ALWAYS with clipsContent === false.
// absoluteBoundingBox on a TEXT node is its text frame, often several times the glyph width.
// absoluteRenderBounds returns CLIPPED bounds once clipping is on, which hides overflow.
const ink = n => n.absoluteRenderBounds || n.absoluteBoundingBox;
const rel = (f, n) => { const fb=f.absoluteBoundingBox, b=ink(n);
  return {x:b.x-fb.x, y:b.y-fb.y, w:b.width, h:b.height, r:b.x-fb.x+b.width, b:b.y-fb.y+b.height}; };
const sH = (n,h) => { const b=ink(n); if(b&&b.height>0) n.rescale(h/b.height); return n; };
const sW = (n,w) => { const b=ink(n); if(b&&b.width>0)  n.rescale(w/b.width);  return n; };
const at = (f,n,x,y) => { const fb=f.absoluteBoundingBox,b=ink(n); n.x+=(fb.x+x)-b.x; n.y+=(fb.y+y)-b.y; return n; };

// ---- imagery ---------------------------------------------------------------------
/** Pan range available is 1 - sw. At zoom 1 a 3:2 source in a 1.565 frame gives 0.048, i.e. none. */
const zoomForPan = (w,h,iw,ih,pan) => Math.min(1, w*ih/(h*iw)) / (1-pan);
const cropTransform = (w,h,iw,ih,fx,fy,zoom) => {
  const r=w*ih/(h*iw), k=Math.max(1,zoom||1);
  const sw=Math.min(1,r)/k, sh=Math.min(1,1/r)/k, c=(v,m)=>Math.max(0,Math.min(m,v));
  return [[sw,0,c(fx-sw/2,1-sw)],[0,sh,c(fy-sh/2,1-sh)]];
};
/** Place the subject deliberately: focalX that puts subjectX at targetFrameX (0..1). */
const focalFor = (w,h,iw,ih,zoom,subjectX,targetFrameX) => {
  const sw=Math.min(1, w*ih/(h*iw))/Math.max(1,zoom);
  return subjectX - targetFrameX*sw + sw/2;
};
const photo = (f,x,y,w,h,hash,fx,fy,zoom,name,radius,iw,ih) => {
  const n=figma.createRectangle(); f.appendChild(n); n.name=name||'Photography';
  n.resize(w,h); n.x=x; n.y=y; n.cornerRadius = radius===undefined?12:radius;
  n.fills=[{type:'IMAGE',imageHash:hash,scaleMode:'CROP',
            imageTransform:cropTransform(w,h,iw||2400,ih||1600,fx,fy,zoom)}];
  return n;
};
/** Span the FULL frame. A partial rectangle shows its own edge as a hard seam. */
const scrim = (f,x,y,w,h,dir,floor) => {
  const s=figma.createRectangle(); f.appendChild(s); s.name='Legibility scrim';
  s.resize(w,h); s.x=x; s.y=y;
  const t = dir==='left' ? [[-1,0,1],[0,1,0]] : dir==='up' ? [[0,1,0],[1,0,0]] : [[1,0,0],[0,1,0]];
  const a0 = floor===undefined ? 0 : floor;
  s.fills=[{type:'GRADIENT_LINEAR',gradientTransform:t,gradientStops:[
    {position:0,   color:{r:0.04,g:0.04,b:0.04,a:a0}},
    {position:0.5, color:{r:0.04,g:0.04,b:0.04,a:Math.max(0.45,a0+0.17)}},
    {position:1,   color:{r:0.04,g:0.04,b:0.04,a:0.88}}]}];
  return s;
};

// ---- the offer lockup ------------------------------------------------------------
/** Grain is an IMAGE paint OVER the solid, never instead of it. The DS Grunge texture is
 *  dark, so MULTIPLY at ~0.17; at 0.5 it turns white type grey. */
const grainy = (n,color) => { n.fills=[{type:'SOLID',color},
  {type:'IMAGE',imageHash:GRAIN_HASH,scaleMode:'TILE',scalingFactor:0.12,opacity:0.17,blendMode:'MULTIPLY'}]; };

/**
 * Variant A (default Bump): prefix rotated 90 left of the numeral, unit over suffix to the
 * right, code on a plate below.
 * NOTE: `X` is the NUMERAL's left edge. The rotated prefix extends LEFT of it, so the block's
 * true left is smaller than X. Re-align the group to the margin afterwards, or pass X already
 * offset. Getting this wrong pushes blocks off-canvas.
 * `part` is a function key -> a fresh clone of that typeset word.
 */
function lockupA(f, part, X, Y, cap, color, plateColor, withCode) {
  const R = RATIO.A;
  const num = sH(part('numeral'), cap);            at(f,num,X,Y);  const n = rel(f,num);
  const unit= sH(part('unit'), cap*R.unit);        at(f,unit,n.r+cap*0.056,Y); const u = rel(f,unit);
  const suf = sH(part('suffix'), cap*R.suffix);    at(f,suf,u.x,u.b+cap*0.060);
  const pre = sW(part('prefix'), cap*R.prefix);    pre.rotation = R.prefixRotation;
  const p0 = rel(f,pre); pre.x += (X - cap*0.10 - p0.w) - p0.x; pre.y += Y - p0.y;
  for (const t of [num,unit,suf,pre]) grainy(t,color);
  const left = rel(f,pre).x, bottom = Math.max(rel(f,suf).b, rel(f,num).b);
  let out = {left, right: Math.max(rel(f,unit).r, rel(f,suf).r), top:Y, bottom};
  if (withCode !== false) {
    const code = sH(part('code'), cap*R.code); at(f,code,left,bottom+cap*0.21);
    const cb = rel(f,code);
    const plate = figma.createRectangle(); f.appendChild(plate); plate.name='Code plate';
    plate.resize(cb.w*1.19, cb.h*2.05);              // measured on Wk20, Wk17-18, Wk13-14
    plate.x = cb.x - cb.w*0.095; plate.y = cb.y - cb.h*0.525;
    plate.cornerRadius = 5; plate.fills=[{type:'SOLID',color:plateColor}];
    f.appendChild(code); code.fills=[{type:'SOLID',color}];   // code stays flat, never grained
    out.bottom = rel(f,code).b;
  }
  return out;
}
/** Variant B: prefix horizontal above the numeral, code ABOVE the prefix. */
function lockupB(f, part, X, Y, cap, color, plateColor) {
  const R = RATIO.B;
  const code = sH(part('code'), cap*R.code);   at(f,code,X,Y); const c0 = rel(f,code);
  const pre  = sH(part('prefix'), cap*R.prefix); at(f,pre,X,c0.b+cap*0.10); const p = rel(f,pre);
  const num  = sH(part('numeral'), cap);       at(f,num,X,p.b+cap*0.07); const n = rel(f,num);
  const unit = sH(part('unit'), cap*R.unit);   at(f,unit,n.r+cap*0.056,n.y); const u = rel(f,unit);
  const suf  = sH(part('suffix'), cap*R.suffix); at(f,suf,u.x,u.b+cap*0.060);
  for (const t of [num,unit,suf,pre]) t.fills=[{type:'SOLID',color}];
  return {left:X, right:Math.max(rel(f,unit).r, rel(f,suf).r), top:c0.y, bottom:Math.max(rel(f,suf).b, rel(f,num).b)};
}
const cta = (f, part, cap, x, y, fill, labelColor) => {
  const l = sH(part('shop'), cap); const lb = rel(f,l);
  const b = figma.createRectangle(); f.appendChild(b); b.name='CTA / Shop Now';
  b.resize(lb.w+cap*2.4, lb.h+cap*1.5); b.x=x; b.y=y; b.cornerRadius=8;
  b.fills=[{type:'SOLID',color:fill}];
  f.appendChild(l); at(f,l,x+cap*1.2,y+cap*0.75); l.fills=[{type:'SOLID',color:labelColor}];
  return y + b.height;
};

// ---- parts frame -----------------------------------------------------------------
/** Text cannot be authored (Quiet Sans is absent on the render host), so words are harvested
 *  once from a detached lockup and cloned thereafter. Returns {key: nodeId}. */
async function harvestParts(page, lockupInstanceId, standalone) {
  const parts = figma.createFrame(); page.appendChild(parts);
  parts.name='· PARTS · harvested typeset words (source, do not export)';
  parts.resize(2400,900); parts.x=-3200; parts.y=0; parts.clipsContent=false;
  const lock = (await figma.getNodeByIdAsync(lockupInstanceId)).clone(); parts.appendChild(lock);
  let block = lock.detachInstance();
  for (let i=0;i<14;i++){ const inst = block.findOne(n=>n.type==='INSTANCE'); if(!inst) break; inst.detachInstance(); }
  const want = {'EXTRA':'prefix','20':'numeral','%':'unit','OFF':'suffix'};
  const made = {}; let x = 40;
  for (const t of block.findAll(n=>n.type==='TEXT')) {
    const k = want[t.characters.trim()]; if(!k||made[k]) continue;
    parts.appendChild(t); t.name='part/'+k; t.x=x; t.y=40; x+=t.width+40; made[k]=t.id;
  }
  block.remove();
  for (const [k,id] of Object.entries(standalone||{})) {
    const n=(await figma.getNodeByIdAsync(id)).clone(); parts.appendChild(n);
    n.name='part/'+k; n.x=x; n.y=520; x+=Math.min(n.width,600)+40; made[k]=n.id;
  }
  return {partsFrame:parts.id, parts:made};
}

// ---- layout and audit ------------------------------------------------------------
/** Rows per channel, advancing by the TALLEST frame in the row. Fixed steps cause overlaps. */
function layoutRows(page, order, gapX, gapY) {
  const groups={};
  for (const f of page.children){ if(f.type!=='FRAME') continue;
    const g = order.find(o=>f.name.startsWith(o)) || 'Other';
    (groups[g]=groups[g]||[]).push(f); }
  for (const g of Object.keys(groups)) groups[g].sort((a,b)=>a.name.localeCompare(b.name));
  let y=0; const rows=[];
  for (const g of order.concat(['Other'])) {
    const list=groups[g]; if(!list||!list.length) continue;
    let x=0,maxH=0;
    for (const f of list){ f.x=x; f.y=y; x+=f.width+(gapX||120); maxH=Math.max(maxH,f.height); }
    rows.push({row:g,count:list.length,y:Math.round(y)}); y+=maxH+(gapY||200);
  }
  return rows;
}
/**
 * Geometry audit. Cheaper than a screenshot and catches everything measurable.
 * MUST run with clipping off, or overflow is invisible.
 */
function auditPage(page, spec, keyOf, artRe) {
  const ART = artRe || /photograph|Photography|scrim|Category image|Product image|Brand tile|band|Collage|PARTS/i;
  const R=n=>Math.round(n);
  for (const f of page.children) if(f.type==='FRAME') f.clipsContent=false;
  const size=[], over=[], collide=[], unsafe=[], frames=[];
  for (const f of page.children) {
    if (f.type!=='FRAME' || /PARTS/.test(f.name)) continue;
    frames.push(f.name);
    const fb=f.absoluteBoundingBox, w=R(f.width), h=R(f.height);
    const exp = spec[keyOf(f.name)];
    if (exp && (w!==exp[0]||h!==exp[1])) size.push(f.name+' '+w+'x'+h+' expected '+exp.join('x'));
    const copy=[];
    for (const c of f.children) {
      const b=ink(c); if(!b) continue;
      const o = Math.max(0,fb.x-b.x)+Math.max(0,(b.x+b.width)-(fb.x+fb.width))
              + Math.max(0,fb.y-b.y)+Math.max(0,(b.y+b.height)-(fb.y+fb.height));
      if (o>2 && !ART.test(c.name)) over.push(f.name+' :: '+c.name.slice(0,24)+' by '+R(o));
      if (!ART.test(c.name)) copy.push({n:c.name.slice(0,18), b, cta:/CTA/.test(c.name)});
    }
    for (let i=0;i<copy.length;i++) for (let j=i+1;j<copy.length;j++) {
      if (copy[i].cta !== copy[j].cta) continue;        // a label inside its own button is fine
      const a=copy[i].b, c=copy[j].b;
      const ox=Math.min(a.x+a.width,c.x+c.width)-Math.max(a.x,c.x);
      const oy=Math.min(a.y+a.height,c.y+c.height)-Math.max(a.y,c.y);
      if (ox>3&&oy>3) collide.push(f.name.slice(0,28)+' :: '+copy[i].n+' x '+copy[j].n);
    }
    const res = SAFE[w+'x'+h];
    if (res) for (const c of f.children) {
      const b=ink(c); if(!b||ART.test(c.name)) continue;
      const top=b.y-fb.y, bot=(b.y+b.height)-fb.y;
      if (top<res[0]||bot>h-res[1]) unsafe.push(f.name+' :: '+c.name.slice(0,20));
    }
  }
  for (const f of page.children) if(f.type==='FRAME'&&!/PARTS/.test(f.name)) f.clipsContent=true;
  return {frames:frames.length, sizeMismatches:size, outsideFrame:over, collisions:collide, safeZoneBreaches:unsafe};
}
/** Copy can clear every frame edge and still sit on the photography. Move it to the free column. */
function keepCopyOffArt(f, artRe, margin) {
  const ART = artRe || /photograph|Photography|Category image|Product image|Brand tile|band|Collage/i;
  const fb=f.absoluteBoundingBox;
  const art = f.children.filter(n=>ART.test(n.name)).map(n=>({n,b:n.absoluteBoundingBox}))
    .filter(a=>a.b && !(a.b.width>=f.width-1 && a.b.height>=f.height-1));   // full-bleed sits behind by design
  const copy = f.children.filter(n=>!ART.test(n.name) && !/scrim/i.test(n.name));
  if (!art.length || !copy.length) return null;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for (const n of copy){ const b=ink(n); if(!b) continue;
    x0=Math.min(x0,b.x);x1=Math.max(x1,b.x+b.width);y0=Math.min(y0,b.y);y1=Math.max(y1,b.y+b.height); }
  const hit = art.filter(a=>Math.min(x1,a.b.x+a.b.width)-Math.max(x0,a.b.x)>4 &&
                            Math.min(y1,a.b.y+a.b.height)-Math.max(y0,a.b.y)>4);
  if (!hit.length) return null;
  const m = margin || (f.width<600?Math.round(f.width*0.064):Math.round(f.width*0.033));
  const artLeft=Math.min(...hit.map(a=>a.b.x-fb.x)), artRight=Math.max(...hit.map(a=>a.b.x-fb.x+a.b.width));
  const w=x1-x0;
  let dx=null;
  if (artLeft-m >= w+m) dx=(fb.x+m)-x0;
  else if (f.width-m-artRight >= w+m) dx=(fb.x+artRight+m)-x0;
  if (dx===null) return {issue:'no free column wide enough'};
  for (const n of copy) n.x+=dx;
  return {movedBy:Math.round(dx)};
}


// ---- cross-file resolution -------------------------------------------------------
/**
 * Resolve a library family by key in ANY subscribed file.
 * Families with variants are COMPONENT SETS. importComponentByKeyAsync fails on them with
 * "Component with key ... not found", which looks exactly like an unsubscribed library and has
 * already caused one false blocker. Always try both.
 */
async function resolveFamily(key, variantMatch) {
  try { return await figma.importComponentByKeyAsync(key); } catch (e) {}
  const set = await figma.importComponentSetByKeyAsync(key);   // throws if genuinely absent
  if (!variantMatch) return set.children.find(c=>c.type==='COMPONENT') || set.children[0];
  const hit = set.children.find(c => c.type==='COMPONENT' &&
    Object.entries(variantMatch).every(([k,v]) => c.variantProperties && c.variantProperties[k]===v));
  return hit || set.children.find(c=>c.type==='COMPONENT') || set.children[0];
}
/** Tone and the other library collections are REMOTE in a subscribed file;
 *  getLocalVariableCollectionsAsync returns nothing. Import one variable to reach the collection. */
async function libraryCollection(nameRe) {
  const libs = await figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync();
  const c = libs.find(x => nameRe.test(x.name)); if (!c) return null;
  const vars = await figma.teamLibrary.getVariablesInLibraryCollectionAsync(c.key);
  const v = await figma.variables.importVariableByKeyAsync(vars[0].key);
  return figma.variables.getVariableCollectionByIdAsync(v.variableCollectionId);
}
const setToneMode = (node, coll, name) => {
  const m = coll && coll.modes.find(x => new RegExp(name,'i').test(x.name));
  if (m) node.setExplicitVariableModeForCollection(coll, m.modeId);
};
/** Gallery imagery in a subscribed file: import the component and read its image paint. */
async function galleryPaint(componentKey) {
  const c = await figma.importComponentByKeyAsync(componentKey);
  const holder = ('fills' in c && Array.isArray(c.fills) && c.fills.some(p=>p.type==='IMAGE'))
    ? c : c.findOne(n => 'fills' in n && Array.isArray(n.fills) && n.fills.some(p=>p.type==='IMAGE'));
  const p = holder && holder.fills.find(q => q.type==='IMAGE');
  return p ? p.imageHash : null;
}


// ---- expected overlaps -----------------------------------------------------------
/**
 * Overlaps that are the design, not defects. Exempt these in auditPage rather than reporting
 * them as false positives: a label inside its own button, urgency copy on its own badge or
 * plate, and a caption over the tile photograph it belongs to.
 */
function overlapIsExpected(a, b) {
  const pair = (re1, re2) => (re1.test(a.name) && re2.test(b.name)) || (re1.test(b.name) && re2.test(a.name));
  return pair(/CTA/i, /shop|label/i)
      || pair(/badge|Code plate|plate/i, /^part\/|urgency|CODE |Ends |Limited/i)
      || pair(/Category image|Product image|Brand tile|tile/i, /label|caption|^part\/|scrim/i);
}


// ---- choosing photography --------------------------------------------------------
/**
 * The gallery has eight pursuits: brand, camp, climb, general, hike, landscape,
 * product-gear, water-swim. There is NO winter, ski or snowboard imagery. When a campaign
 * calls for one of those, fall back rather than dropping imagery — a grey plate where a
 * photograph belongs is a failed asset.
 */
const PURSUIT_FALLBACK = {
  ski:['landscape','hike','general'], snowboard:['landscape','hike','general'],
  winter:['landscape','hike','general'], snow:['landscape','hike','general'],
  camp:['camp','hike','general'], hike:['hike','camp','general'],
  climb:['climb','hike','general'], bike:['general','hike','landscape'],
  water:['water-swim','general'], swim:['water-swim','general'],
  run:['hike','general'], footwear:['product-gear','general'],
  clothing:['general','hike'], brand:['brand','general'], gear:['product-gear','general']
};
/** Returns {pursuit, substituted} — substituted is true when the first choice was unavailable. */
function pickPursuit(theme, gallery) {
  const have = new Set(gallery.images.map(i => i.pursuit));
  const t = String(theme||'').toLowerCase();
  const key = Object.keys(PURSUIT_FALLBACK).find(k => t.includes(k));
  const chain = (key ? PURSUIT_FALLBACK[key] : []).concat(['general','landscape','hike']);
  for (let i=0;i<chain.length;i++) if (have.has(chain[i]))
    return {pursuit:chain[i], substituted: i>0 || !key, wanted:key||theme};
  return {pursuit:[...have][0], substituted:true, wanted:key||theme};
}
/** Nth image of a pursuit, cycling, so repeated calls vary the frame. */
const pursuitImage = (gallery, pursuit, n) => {
  const list = gallery.images.filter(i => i.pursuit === pursuit);
  return list.length ? list[n % list.length] : null;
};
/** Fails a build that was meant to carry photography and does not. Run before reporting. */
function auditPhotography(page, exempt) {
  const EX = exempt || /PARTS|Badging|· Type$|flat-field/i;
  const missing = [];
  for (const f of page.children) {
    if (f.type !== 'FRAME' || EX.test(f.name)) continue;
    const photos = f.findAll(n => n.type !== 'TEXT' && 'fills' in n && Array.isArray(n.fills)
      && n.fills.some(p => p.type === 'IMAGE' && p.imageHash));
    if (!photos.length) missing.push(f.name);
  }
  return missing;   // non-empty means the build is not finished
}


// ---- exploration -----------------------------------------------------------------
/**
 * Seeded sampler over grammar.variationAxes. The grammar decides what may vary; this only
 * draws from it. Nothing here scores or ranks — a vector either satisfies the distinctness
 * constraint or it is redrawn.
 */
function makeRng(seedStr) {
  let h = 2166136261;
  for (let i=0;i<seedStr.length;i++){ h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
}
/** One independent stream per axis, so axes do not move in lockstep with the seed. */
const axisRng = (seed, axis) => makeRng('sac|' + seed + '|' + axis);

function sampleChoice(grammar, degree, seed, assetId, constraints) {
  const cfg = grammar.variationAxes.degrees[degree];
  const axes = grammar.variationAxes.axes;
  const free = cfg.free === 'all' ? Object.keys(axes) : cfg.free;
  const out = Object.assign({}, cfg.fixed || {});
  for (const axis of free) {
    const def = axes[axis]; if (!def) continue;
    const r = axisRng(seed + '|' + assetId, axis)();
    if (def.values) out[axis] = def.values[Math.floor(r * def.values.length) % def.values.length];
    else if (def.range && typeof def.range[0] === 'number') {
      const [lo,hi] = def.range;
      out[axis] = Number.isInteger(lo) && Number.isInteger(hi)
        ? lo + Math.floor(r * (hi - lo + 1))
        : Math.round((lo + r * (hi - lo)) * 100) / 100;
    }
  }
  // Surface rules and invariants win over the draw.
  if (constraints) for (const [k,v] of Object.entries(constraints)) out[k] = v;
  if (out['lockup.variant'] === 'A-rotated-prefix') out['type.grain'] = true;
  if (out['lockup.variant'] === 'B-stacked-prefix') out['type.grain'] = false;
  return out;
}
const vectorDistance = (a, b) => Object.keys(a).filter(k => String(a[k]) !== String(b[k])).length;
/** Redraw until the vector differs enough from everything already used in this run. */
function sampleDistinct(grammar, degree, seed, assetId, used, minDiff, constraints) {
  for (let n = 0; n < 24; n++) {
    const v = sampleChoice(grammar, degree, seed + '|' + n, assetId, constraints);
    if (used.every(u => vectorDistance(u, v) >= (minDiff || 4))) { used.push(v); return v; }
  }
  const v = sampleChoice(grammar, degree, seed + '|fallback', assetId, constraints);
  used.push(v); return v;   // report that distinctness could not be met
}
/** Persist the vector so the next run can differ from this one. */
const recordChoice = (frame, seed, vector) =>
  frame.setSharedPluginData('sacCampaign','choice', JSON.stringify({seed, vector}));
const readChoices = page => page.children
  .map(f => { try { return JSON.parse(f.getSharedPluginData('sacCampaign','choice')||'null'); } catch(e){ return null; } })
  .filter(Boolean);
/** A run where every frame shares archetype and placement has not explored. */
function auditVariety(page) {
  const vs = readChoices(page).map(c => c.vector);
  if (vs.length < 2) return {ok:true, note:'too few frames to assess'};
  const spread = {};
  for (const k of ['archetype','lockup.variant','lockup.placement','photo.treatment','surface']) {
    spread[k] = new Set(vs.map(v => String(v[k]))).size;
  }
  const flat = Object.values(spread).every(n => n <= 1);
  return {ok: !flat, distinctValuesPerAxis: spread,
          verdict: flat ? 'FAILED TO EXPLORE — every asset shares the same composition' : 'varied'};
}


// ---- corner ribbon ---------------------------------------------------------------
/**
 * Diagonal urgency ribbon anchored to a frame corner, as SC26_0060 Wk35-36 Ends Today uses.
 * A rotated node's bounds are NOT where you placed it, so this measures the rotated ink and
 * returns a keep-out rect. Nothing else may be positioned inside that rect.
 */
function cornerRibbon(f, part, capH, corner, fill, labelColor) {
  const angle = corner === 'top-left' || corner === 'bottom-right' ? 35 : -35;
  const label = sH(part('urgency'), capH); const lb = rel(f, label);
  const band = figma.createRectangle(); f.appendChild(band); band.name = 'Urgency ribbon';
  band.resize(lb.w + capH * 9, lb.h + capH * 2.2);
  band.fills = [{type:'SOLID', color: fill}];
  band.rotation = angle;
  const bb = rel(f, band);
  const nearTop = corner.startsWith('top'), nearLeft = corner.endsWith('left');
  band.x += (nearLeft ? -bb.w * 0.28 : f.width - bb.w * 0.72) - bb.x;
  band.y += (nearTop  ? -bb.h * 0.30 : f.height - bb.h * 0.70) - bb.y;
  const nb = rel(f, band);
  f.appendChild(label);
  label.rotation = angle;
  const l2 = rel(f, label);
  label.x += (nb.x + (nb.w - l2.w) / 2) - l2.x;
  label.y += (nb.y + (nb.h - l2.h) / 2) - l2.y;
  label.fills = [{type:'SOLID', color: labelColor}];
  const keepOut = rel(f, band);
  return {band, label, keepOut};   // pass keepOut to reconcileFrame as a reserved region
}

// ---- final reconciliation --------------------------------------------------------
/**
 * Run LAST, before layout and reporting. Clamps copy inside the margins and pushes apart
 * anything still overlapping. This is what turns "needs your eye" into a finished frame —
 * three runs in a row have shipped small CTA overflows and ribbon collisions that this fixes
 * deterministically. Verify with auditPage, NOT with a screenshot.
 */
function reconcileFrame(f, opts) {
  const o = opts || {};
  const ART = o.art || /photograph|Photography|scrim|Category image|Product image|Brand tile|band|Collage|image/i;
  const expected = o.expected || overlapIsExpected;
  const m = o.margin || (f.width < 600 ? Math.round(f.width * 0.064) : Math.round(f.width * 0.033));
  const wasClipping = f.clipsContent; f.clipsContent = false;
  const fb = f.absoluteBoundingBox;
  const mv = f.children.filter(n => !ART.test(n.name));
  // A short band has no vertical room. Pushing elements DOWN there turns a small collision into
  // a large overflow — it made two frames worse on a live board. Separate along x instead.
  const compact = f.height < 400;
  const fixes = [];
  const clamp = () => { for (const n of mv) { const b = ink(n); if (!b) continue;
    let dx = 0, dy = 0;
    if (b.x - fb.x < m) dx = m - (b.x - fb.x);
    else if ((b.x + b.width) - fb.x > f.width - m) dx = (f.width - m) - ((b.x + b.width) - fb.x);
    if (b.y - fb.y < m * 0.4) dy = m * 0.4 - (b.y - fb.y);
    else if ((b.y + b.height) - fb.y > f.height - m * 0.4) dy = (f.height - m * 0.4) - ((b.y + b.height) - fb.y);
    if (dx || dy) { n.x += dx; n.y += dy; fixes.push('clamped ' + n.name.slice(0,20)); } } };

  clamp();
  for (const k of (o.keepOut || [])) for (const n of mv) {
    if (/ribbon|urgency/i.test(n.name)) continue;
    const b = ink(n); if (!b) continue;
    const bx = b.x - fb.x, by = b.y - fb.y;
    if (Math.min(bx + b.width, k.x + k.w) - Math.max(bx, k.x) > 2 &&
        Math.min(by + b.height, k.y + k.h) - Math.max(by, k.y) > 2) {
      n.y += (k.y + k.h + m * 0.4) - by; fixes.push('cleared keep-out ' + n.name.slice(0,20)); }
  }
  // Move an element together with anything expected to travel with it (a CTA and its label).
  const groupOf = n => [n].concat(mv.filter(x => x !== n && expected(n.name, x.name)));
  for (let pass = 0; pass < 5; pass++) {
    let moved = false;
    for (let i = 0; i < mv.length; i++) for (let j = i + 1; j < mv.length; j++) {
      const A = mv[i], B = mv[j]; if (expected(A.name, B.name)) continue;
      const a = ink(A), b = ink(B); if (!a || !b) continue;
      if (Math.min(a.x+a.width, b.x+b.width) - Math.max(a.x, b.x) <= 3) continue;
      if (Math.min(a.y+a.height, b.y+b.height) - Math.max(a.y, b.y) <= 3) continue;
      if (compact) {
        const right = a.x > b.x ? A : B, left = right === A ? B : A, lb = ink(left);
        const dx = (lb.x + lb.width + m * 0.5) - ink(right).x;
        for (const n of groupOf(right)) n.x += dx;
      } else {
        const lower = a.y > b.y ? A : B, upper = lower === A ? B : A, ub = ink(upper);
        const dy = (ub.y + ub.height + m * 0.35) - ink(lower).y;
        for (const n of groupOf(lower)) n.y += dy;
      }
      moved = true; fixes.push('separated in ' + (compact ? 'x' : 'y'));
    }
    clamp();                     // re-clamp after every separation pass, or separation overflows
    if (!moved) break;
  }
  f.clipsContent = wasClipping;
  return fixes;
}


// ---- cross-run distinctness ------------------------------------------------------
/**
 * Read the choice vectors from every earlier run of this campaign, keyed by asset id, so a
 * rebuild can be required to differ from them. Without this the within-run check still lets an
 * asset come back nearly identical: on a live A/B test one of nine assets differed on a single
 * axis, which reads as "same output" however varied the rest of the board is.
 */
function previousVectors(campaignName) {
  const out = {};
  for (const page of figma.root.children) {
    if (!page.name.includes(campaignName)) continue;
    for (const f of page.children) {
      let v = null; try { v = JSON.parse(f.getSharedPluginData('sacCampaign','choice')||'null'); } catch(e){}
      if (!v) continue;
      const id = f.name.replace(/ · (Type|Image)$/,'');
      (out[id] = out[id] || []).push(v);
    }
  }
  return out;
}
/** Draw a vector that differs from this run's siblings AND from every earlier run of the asset. */
function sampleAcrossRuns(grammar, degree, seed, assetId, usedThisRun, priorRuns, minDiff, constraints) {
  const bar = minDiff || 4;
  const prior = (priorRuns && priorRuns[assetId]) || [];
  for (let n = 0; n < 32; n++) {
    const v = sampleChoice(grammar, degree, seed + '|' + n, assetId, constraints);
    const okNow  = usedThisRun.every(u => vectorDistance(u, v) >= bar);
    const okPast = prior.every(u => vectorDistance(u, v) >= Math.min(bar, 3));
    if (okNow && okPast) { usedThisRun.push(v); return {vector: v, forced: false}; }
  }
  const v = sampleChoice(grammar, degree, seed + '|forced', assetId, constraints);
  usedThisRun.push(v);
  return {vector: v, forced: true};   // report forced draws; do not hide them
}
