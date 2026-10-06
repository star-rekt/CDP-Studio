/** The panel.
 *
 *  TypeScript rather than a script tag, because the compiler is the only thing
 *  that catches a name that was never declared. `pending` was used by the
 *  measure button and declared nowhere: the click threw a ReferenceError, the
 *  handler died silently and the button did nothing at all. Twice before that,
 *  a UI change shipped that quietly did nothing for the same reason -- raw
 *  script in an HTML file is the one part of this plugin nothing checks.
 *
 *  build.mjs bundles this and inlines it where /*INLINE_JS*\/ sits in ui.html.
 */
declare function postMessage(message: unknown, targetOrigin: string): void;

type Msg = Record<string, unknown> & { type: string };

const $ = document.getElementById('app')!;
const send = (m: Msg) => parent.postMessage({ pluginMessage: m }, '*');
let found: any[] = [];
let pending = false;
function el(t: string, txt?: string | null, cls?: string): HTMLElement {const n=document.createElement(t);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(txt: string, fn: () => void, primary?: boolean): HTMLElement {const b=el('button',txt);if(primary)b.className='primary';b.onclick=fn;return b}
function home(){
  $.innerHTML='';
  $.append(el('h2','Measure where photographs can carry type'),
    el('p','Cuts every gallery photograph to each asset format, samples the pixels, and marks the regions that are too busy or too close to the ink. The format decides the crop and the crop decides where copy can go, so each image is measured once per format rather than once.'),
    btn('Measure image safe space',()=>{if(pending)return;pending=true;send({type:'measure'})}),
    el('h2','Rebuild this page’s artwork'),
    el('p','Reads each deliverable frame on the current page, rebuilds it from what it read, then compares the rebuild against the original and lists every difference.'),
    btn('Scan this page',()=>send({type:'scan'}),true));
}
function scanned(m: any) {
  $.innerHTML='';
  found=m.found;
  $.append(el('h2',m.page),el('p',`${found.length} top-level node(s) — the board as it is. Deselect anything you do not want rebuilt.`));
  const chosen=new Set(found.map(f=>f.id));
  for(const f of found){
    const l=el('label');const c=document.createElement('input');c.type='checkbox';c.checked=true;
    c.onchange=()=>c.checked?chosen.add(f.id):chosen.delete(f.id);
    l.append(c,el('span',` ${f.name} — ${f.type} ${f.w}×${f.h}, ${f.nodes} nodes`,'row'));$.append(l);
  }
  const vl=el('label');const vc=document.createElement('input');vc.type='checkbox';vc.checked=true;
  vl.append(vc,el('span',' Also build two variations of each frame','row'));
  $.append(el('p','A variation is the same frame with one thing changed \u2014 the accent recoloured to another colour this board already uses, or every rounded corner squared off. Nothing moves, nothing is added, and each frame reports what the change touched.'),vl);
  $.append(btn('Rebuild selected',()=>send({type:'rebuild',ids:[...chosen],variations:vc.checked}),true),btn('Back',home));
}
function done(m: any) {
  $.innerHTML='';
  const total=m.results.reduce((n: number, r: any)=>n+r.diffCount,0);
  $.append(el('h2',total===0?'Rebuilt — identical':'Rebuilt — '+total+' difference(s)'),
    el('p','Each frame was captured, rebuilt, then captured again and diffed. A difference is a property the rebuild did not reproduce.'));
  for(const r of m.results){
    $.append(el('h2',r.name));
    $.append(el('p',`${r.nodes} nodes in the original, ${r.rebuiltNodes} in the rebuild · `+(r.diffCount===0?'no differences':r.diffCount+' difference(s)'),r.diffCount===0?'ok':'bad'));
    $.append(btn('Show the rebuild',()=>send({type:'focus',nodeId:r.nodeId})),btn('Show the original',()=>send({type:'focus',nodeId:r.sourceId})));
    if(r.variants&&r.variants.length){
      for(const v of r.variants){
        $.append(el('p','\u2192 '+v.name+' \u2014 '+v.explains+(v.changes.length?' ('+v.changes.join(', ')+')':''),'row'));
        $.append(btn('Show '+v.name,()=>send({type:'focus',nodeId:v.nodeId})));
        for(const w of v.warnings)$.append(el('p','\u26a0 '+w,'bad'));
      }
    }
    if(r.issues.length){const d=el('details');d.append(el('summary',r.issues.length+' build note(s)'));for(const i of r.issues)d.append(el('p',i));$.append(d)}
    if(r.diffCount){const d=el('details');d.append(el('summary','Differences'));
      const t=document.createElement('table');
      for(const x of r.diffs){const tr=document.createElement('tr');
        const a=document.createElement('td');a.append(el('code',x.path+' · '+x.field));
        const b=document.createElement('td');b.append(el('code','was '+x.original),document.createElement('br'),el('code','got '+x.rebuilt));
        tr.append(a,b);t.append(tr)}
      d.append(t);if(r.diffCount>r.diffs.length)d.append(el('p',`…and ${r.diffCount-r.diffs.length} more.`));$.append(d)}
  }
  $.append(btn('Back',home));
}
/* Luminance mean and standard deviation per grid cell.
   Decoding a PNG needs a canvas, and this is the only thread that has one. */
async function sample(png: Uint8Array, cellList: any[]) {
  const blob = new Blob([png as unknown as BlobPart], { type: 'image/png' });
  const bmp=await createImageBitmap(blob);
  const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return [];
  g.drawImage(bmp,0,0);
  const out=[];
  for(const cell of cellList){
    const x=Math.floor(cell.x*bmp.width), y=Math.floor(cell.y*bmp.height);
    const w=Math.max(1,Math.floor(cell.w*bmp.width)), h=Math.max(1,Math.floor(cell.h*bmp.height));
    const d=g.getImageData(x,y,w,h).data;
    let sum=0,sq=0,n=0;
    /* Every fourth pixel: the statistic is stable long before the pixel count is,
       and a 9x16 story at full size is a megapixel per cell otherwise. */
    for(let i=0;i<d.length;i+=16){
      const lin=(v: number)=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};
      const L=0.2126*lin(d[i])+0.7152*lin(d[i+1])+0.0722*lin(d[i+2]);
      sum+=L;sq+=L*L;n++;
    }
    const mean=n?sum/n:0;
    const variance=n?Math.max(0,sq/n-mean*mean):0;
    out.push({col:cell.col,row:cell.row,luminance:mean,sigma:Math.sqrt(variance)});
  }
  bmp.close&&bmp.close();
  return out;
}

function measured(m: any) {
  $.innerHTML='';
  $.append(el('h2','Image safe space measured'),
    el('p',`${m.count} measurements — every photograph at every format. Green outlines the largest region that can carry type; red is too busy, purple too close to the ink, orange legible but close.`),
    el('p',`Thresholds used — sigma above ${m.threshold.sigma} is too busy, contrast below ${m.threshold.minContrast}:1 is unreadable, below ${m.threshold.reviewContrast}:1 wants review. These were inherited from an earlier pass and are NOT verified; every cell carries its own numbers so they can be checked.`,'notice'),
    btn('Show the measurements',()=>send({type:'focus',nodeId:m.pageId}),true));
  const t=document.createElement('table');
  const head=document.createElement('tr');
  for(const h of ['image','format','clear cells (white ink)','largest clear region'])
    {const td=document.createElement('td');td.append(el('code',h));head.append(td)}
  t.append(head);
  for(const r of m.rows){
    const tr=document.createElement('tr');
    const b=r.best['#FFFFFF'];
    for(const v of [r.image,r.format,String(r.clear['#FFFFFF']||0)+'/64',
        b?`${Math.round(b.w*100)}% x ${Math.round(b.h*100)}% at ${Math.round(b.x*100)},${Math.round(b.y*100)}`:'none'])
      {const td=document.createElement('td');td.append(el('code',String(v)));tr.append(td)}
    t.append(tr);
  }
  $.append(t);
  for(const n of m.notes||[])$.append(el('p',n,'notice'));
  const d=el('details');d.append(el('summary','Raw measurements (JSON)'));
  const pre=document.createElement('textarea');pre.value=m.json;pre.rows=8;pre.style.width='100%';
  d.append(pre);$.append(d,btn('Back',home));
}

window.onmessage = (e: MessageEvent) => {const m=e.data.pluginMessage;if(!m)return;
  if(m.type==='sample'){
    sample(m.png, m.cells)
      .then(samples=>send({type:'sampled',id:m.id as string,samples}))
      .catch(()=>send({type:'sampled',id:m.id as string,samples:[]}));
    return;
  }
  if(m.type==='measured'){pending=false;measured(m);return;}
  if(m.type==='scanned')scanned(m);
  else if(m.type==='done')done(m);
  else if(m.type==='progress'){$.innerHTML='';$.append(el('h2','Working…'),el('p',m.message))}
  else if(m.type==='error'){$.innerHTML='';$.append(el('h2','Stopped'),el('p',m.message,'bad'),btn('Back',home))}};
home();
