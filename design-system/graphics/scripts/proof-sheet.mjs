/** Renders derived geometry over each source asset so the anchors can be eyeballed. */
import {readFileSync,writeFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const HERE=dirname(fileURLToPath(import.meta.url));
const G=JSON.parse(readFileSync(join(HERE,'..','graphic-geometry.json'),'utf8'));

const card=(name,e)=>{
 const [VW,VH]=e.viewBox;
 const raw=readFileSync(join(HERE,'..','assets',name+'.svg'),'utf8')
   .replace(/<svg[^>]*>/,'').replace(/<\/svg>/,'');
 const O=[];const px=v=>v*VW,py=v=>v*VH;
 const u=Math.max(VW,VH)/60;                      // marker unit, constant on screen
 if(e.kind==='arrow'){
  const [tx,ty]=e.tip,[lx,ly]=e.tail,[dx,dy]=e.direction;
  O.push(`<line x1="${px(lx)}" y1="${py(ly)}" x2="${px(tx)}" y2="${py(ty)}" stroke="#31385C" stroke-width="${u*.3}" stroke-dasharray="${u} ${u}" opacity=".5"/>`);
  O.push(`<circle cx="${px(lx)}" cy="${py(ly)}" r="${u*.9}" fill="none" stroke="#31385C" stroke-width="${u*.3}"/>`);
  O.push(`<line x1="${px(tx)}" y1="${py(ty)}" x2="${px(tx)+dx*u*5}" y2="${py(ty)+dy*u*5}" stroke="#F14222" stroke-width="${u*.45}"/>`);
  O.push(`<circle cx="${px(tx)}" cy="${py(ty)}" r="${u*1.1}" fill="#F14222" fill-opacity=".85"/>`);
  O.push(`<circle cx="${px(tx)}" cy="${py(ty)}" r="${e.tipClearance*Math.max(VW,VH)}" fill="none" stroke="#F14222" stroke-width="${u*.22}" stroke-dasharray="${u*.6} ${u*.6}" opacity=".65"/>`);
 } else if(e.kind==='underline'){
  const y=e.inkCentreY*VH,t=e.medianThickness*VH;
  O.push(`<rect x="0" y="${y-t/2}" width="${VW}" height="${t}" fill="#79AC41" fill-opacity=".28"/>`);
  O.push(`<line x1="0" y1="${y}" x2="${VW}" y2="${y}" stroke="#79AC41" stroke-width="${u*.3}"/>`);
 } else if(e.safeInterior){
  const s=e.safeInterior;
  O.push(`<rect x="${px(s.x)}" y="${py(s.y)}" width="${px(s.width)}" height="${py(s.height)}" fill="#79AC41" fill-opacity=".22" stroke="#79AC41" stroke-width="${u*.35}"/>`);
 }
 const warn=e.kind==='arrow'&&e.headConfidence<2.2;
 const facts=e.kind==='arrow'
  ?`tip [${e.tip}] · dir [${e.direction}] · clearance ${e.tipClearance}`
  :e.kind==='underline'
  ?`thickness ${e.medianThickness} · centre Y ${e.inkCentreY}`
  :e.safeInterior?`safe ${e.safeInterior.width}×${e.safeInterior.height} at ${e.safeInterior.x},${e.safeInterior.y}`:'no safe interior found';
 return `<figure class="${warn?'warn':''}">
  <div class="art"><svg viewBox="0 0 ${VW} ${VH}">${raw}<g>${O.join('')}</g></svg></div>
  <figcaption><b>${name}</b> <span class="k">${e.kind}</span>
   ${warn?'<span class="flag">low confidence — check which end is the head</span>':''}
   <small>${facts}</small>
   <small class="dim">aspect ${e.sourceAspect} · tolerance ±${e.aspectTolerance} · detail ${e.detailDensity}</small>
  </figcaption></figure>`;
};

const order=['arrow','enclosure','backing','underline'];
const body=order.map(k=>{
 const items=Object.entries(G.assets).filter(([,e])=>e.kind===k);
 return `<h2>${k} <span class="dim">(${items.length})</span></h2><div class="grid">${items.map(([n,e])=>card(n,e)).join('')}</div>`;
}).join('');

writeFileSync(join(HERE,'..','geometry-proof.html'),`<!doctype html><meta charset="utf-8">
<title>SAC graphic geometry — derived anchors</title>
<style>
 :root{--bg:#F5EBDF;--ink:#101010;--line:#d8cab8;--dim:#6b6258}
 *{box-sizing:border-box}
 body{margin:0;padding:32px;background:var(--bg);color:var(--ink);
   font:14px/1.5 ui-sans-serif,-apple-system,Segoe UI,Roboto,sans-serif}
 header{max-width:820px;margin:0 0 28px}
 h1{font-size:22px;margin:0 0 6px} h2{margin:34px 0 12px;font-size:15px;text-transform:uppercase;letter-spacing:.09em}
 p{margin:0 0 8px;max-width:820px}
 .dim{color:var(--dim);font-weight:400}
 .grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
 figure{margin:0;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden}
 figure.warn{border-color:#F14222;box-shadow:0 0 0 2px rgba(241,66,34,.16)}
 .art{aspect-ratio:3/2;display:grid;place-items:center;padding:16px;background:
   repeating-conic-gradient(#f6f6f6 0 25%,#fff 0 50%) 0 0/16px 16px}
 .art svg{max-width:100%;max-height:100%}
 figcaption{padding:10px 12px;border-top:1px solid var(--line)}
 .k{color:var(--dim);font-size:12px}
 small{display:block;font-size:11.5px;color:var(--dim);margin-top:3px;font-variant-numeric:tabular-nums}
 .flag{display:inline-block;margin-top:5px;padding:2px 7px;border-radius:99px;
   background:#F14222;color:#fff;font-size:10.5px;letter-spacing:.03em}
 code{background:#00000010;padding:1px 5px;border-radius:4px}
 @media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#17150f;--ink:#F5EBDF;--line:#3a352c;--dim:#9b9384}
  :root:not([data-theme="light"]) figure{background:#201d16}
  :root:not([data-theme="light"]) .art{background:repeating-conic-gradient(#262219 0 25%,#201d16 0 50%) 0 0/16px 16px}}
</style>
<header>
<h1>SAC graphic geometry — derived anchors</h1>
<p>Candidates derived from <code>assets/*.svg</code>. Nothing here is verified yet.</p>
<p><b style="color:#F14222">Red</b> = arrow tip, its direction ray and clearance radius.
<b style="color:#31385C">Blue</b> = tail. <b style="color:#79AC41">Green</b> = safe interior, or an underline's
stroke band. Cards outlined in red are arrows where both ends look alike, so the head may be picked wrong.</p>
</header>${body}
<p class="dim" style="margin-top:36px">Regenerate: <code>node scripts/derive-geometry.mjs &amp;&amp; node scripts/proof-sheet.mjs</code></p>`);
console.log('wrote design-system/graphics/geometry-proof.html');
