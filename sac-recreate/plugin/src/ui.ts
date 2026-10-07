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
let pursuits: { id: string; label: string; count: number }[] = [];
let lastPursuits: { id: string; label: string; count: number }[] = [];
/** What the brief field holds, as BOTH readings, because the two rules need
 *  different things and picking one destroys the other.
 *
 *  The markup carries the bold labels -- Wrike marks every field name in <b>,
 *  and that is how 'CPLP Tiles:' is told from a sentence mentioning one. The
 *  text carries the line breaks, and nearly every list rule is anchored to a
 *  line: E1..E7, the category lists, the named concepts.
 *
 *  Sending one or the other was the bug. A paste with no bold fell to
 *  `textContent`, which concatenates the text nodes with NOTHING between them
 *  -- the whole brief arrives as a single line. Measured on a real Wrike
 *  paste: 7 email sends, 9 CPLP categories and 2 social concepts all read as
 *  zero, and the build then places one of each instead of seven and nine.
 *  `innerText` is computed from the rendered layout, so it keeps the breaks. */
function briefOf(el: HTMLElement): { text: string; plain: string } {
  return { text: el.innerHTML || '', plain: el.innerText || el.textContent || '' };
}
let pending = false;
function el(t: string, txt?: string | null, cls?: string): HTMLElement {const n=document.createElement(t);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n}
function btn(txt: string, fn: () => void, primary?: boolean): HTMLElement {const b=el('button',txt);if(primary)b.className='primary';b.onclick=fn;return b}
function home(){
  $.innerHTML='';
  $.append(el('h2','Rebuild this page’s artwork'),
    el('p','Reads each deliverable frame on the current page, rebuilds it from what it read, then compares the rebuild against the original and lists every difference.'),
    btn('Scan this page',()=>send({type:'scan'}),true));

  // The other way in: a brief rather than whatever page happens to be open.
  $.append(el('h2','…or build from a brief'),
    el('p','Paste the campaign brief. The plugin picks the nearest reference board and places its published frames — the artwork itself, instanced from the library, not a copy of it. Tick the box below to also write the brief’s offer, dates and code into the slots each board declares.'));
  // An editable div, not a textarea.
  //
  //   A textarea holds plain text, so pasting a brief out of Wrike throws away
  //   the one thing that makes it readable: every label in it is bold. 'Sale
  //   Name', 'Offer', 'Code', 'Dates', every section heading. A contenteditable
  //   field keeps the markup the clipboard carries, and the parser then reads
  //   structure the author gave rather than guessing which line is a label.
  const ta=document.createElement('div');
  ta.className='brief';
  (ta as HTMLElement).contentEditable='true';
  (ta as HTMLElement).setAttribute('data-placeholder',
    'Paste the brief here — keep its formatting; the bold labels are read.');
  // What kind of campaign this is. Read from the brief unless stated here --
  // a brief that says 'extra 65% off' and never puts spend and save together
  // reads as a bump, and then the whole run is grounded in the wrong design.
  const tl=el('label');
  const tsel=document.createElement('select');
  for(const [v,label] of [['','Read it from the brief'],['flash-sale','Flash sale'],
      ['bump','Bump'],['spend-save','Spend & save'],['named-sale','Named sale']]){
    const o=document.createElement('option'); o.value=v; o.textContent=label; tsel.append(o);
  }
  tl.append(el('span','Campaign type: ','row'),tsel);

  const pl=el('label');
  const sel=document.createElement('select');
  const anyP=document.createElement('option'); anyP.value=''; anyP.textContent='Any pursuit';
  sel.append(anyP);
  for(const p of lastPursuits){const o=document.createElement('option');o.value=p.id;
    o.textContent=p.label+' ('+p.count+')';sel.append(o);}
  pl.append(el('span','Photographs: ','row'),sel);

  // On by default. It was off while the boards themselves were still coming
  // out wrong -- place it correctly first, change its words second -- and that
  // step is done, so a build that leaves the previous campaign's numbers on the
  // artwork is not the useful default any more.
  const bvl=el('label');
  const bvc=document.createElement('input'); (bvc as HTMLInputElement).type='checkbox';
  (bvc as HTMLInputElement).checked=true;
  bvl.append(bvc,el('span',' Change the text to match the brief','row'));

  const ivl=el('label');
  const ivc=document.createElement('input'); (ivc as HTMLInputElement).type='checkbox';
  (ivc as HTMLInputElement).checked=false;
  ivl.append(ivc,el('span',' Also build 3 iterations of each board','row'));

  $.append(tl,pl,bvl,ivl,ta,
    btn('Build from this brief',()=>send({type:'build',...briefOf(ta),
      pursuit:sel.value,campaignType:tsel.value,text2:(bvc as HTMLInputElement).checked,
      variations:(ivc as HTMLInputElement).checked}),true),
    btn('Just read it, don’t build',()=>send({type:'brief',...briefOf(ta),
      campaignType:tsel.value})));

  // Storing a board. A brief reproduces a real capture, so the eight boards
  // are scanned once, each in its own file, and kept from then on.
  $.append(el('h2','Reference boards stored'),
    el('p','A brief does not draw a layout — it reproduces one of these and changes the words and the photographs. Open each reference board in its own file and store it once.'));
  const name=document.createElement('input');
  (name as HTMLInputElement).placeholder='Campaign name (defaults to the page name)';
  $.append(name,
    btn('Store this board for briefs',()=>send({type:'store',campaign:(name as HTMLInputElement).value})),
    btn('Forget all stored boards',()=>send({type:'forget'})));
  $.append(btn('What is stored?',()=>send({type:'stored?'})));
}
function scanned(m: any) {
  $.innerHTML='';
  found=m.found; pursuits=m.pursuits||[]; lastPursuits=pursuits;
  $.append(el('h2',m.page),el('p',`${found.length} top-level node(s) — the board as it is. Deselect anything you do not want rebuilt.`));
  const chosen=new Set(found.map(f=>f.id));
  for(const f of found){
    const l=el('label');const c=document.createElement('input');c.type='checkbox';c.checked=true;
    c.onchange=()=>c.checked?chosen.add(f.id):chosen.delete(f.id);
    l.append(c,el('span',` ${f.name} — ${f.type} ${f.w}×${f.h}, ${f.nodes} nodes`,'row'));$.append(l);
  }
  const vl=el('label');const vc=document.createElement('input');vc.type='checkbox';vc.checked=true;
  vl.append(vc,el('span',' Also build two variations of each frame','row'));
  $.append(el('p','A variation is the same frame with one thing changed \u2014 the accent recoloured to another colour this board already uses, every rounded corner squared off or taken to a full pill, or the photograph swapped for one published with a copy zone and the copy moved into it. Nothing is added or rearranged, and each frame reports what the change touched.'),vl);

  // Which photographs the swap may draw from. Left on 'any' a sale with nothing
  // to do with the sea can be handed a beach, which is what happened.
  const pl=el('label');
  const sel=document.createElement('select');
  const any=document.createElement('option'); any.value=''; any.textContent='Any pursuit';
  sel.append(any);
  for(const p of pursuits){
    const o=document.createElement('option'); o.value=p.id;
    o.textContent=p.label+' ('+p.count+')'; sel.append(o);
  }
  pl.append(el('span','Photographs for the swap: ','row'),sel);
  $.append(pl,el('p','The swap only takes photographs from the pursuit chosen here. A frame with none that fit is left without that variation rather than given an unrelated picture.','row'));

  $.append(btn('Rebuild selected',()=>send({type:'rebuild',ids:[...chosen],variations:vc.checked,pursuit:sel.value}),true),btn('Back',home));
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
function briefRead(m: any){
  const b=m.brief, x=m.match;
  $.innerHTML='';
  $.append(el('h2','What the brief says'));
  const row=(k: string,v: string)=>$.append(el('p',k+': '+v,'row'));
  row('Campaign type',b.type);
  row('Offer',b.offer);
  if(b.code)row('Code',b.code);
  if(b.duration)row('Duration',b.duration);
  row('Phases',b.phases.join(', '));
  row('Formats asked for',b.formats.join(', '));
  if(b.placeholders.length){
    $.append(el('h2','Filled in, not found'));
    for(const p of b.placeholders)$.append(el('p','• '+p,'row'));
  }
  $.append(el('h2','Grounded in'));
  $.append(el('p',x.why));
  $.append(el('p',`${x.campaign} carries: ${x.formats.join(', ')}`,'row'));
  if(x.missing.length)$.append(el('p','Not on this board: '+x.missing.join(', '),'bad'));
  $.append(el('p','Next nearest: '+x.runnersUp.map((r: any)=>r.campaign+' ('+r.score+')').join(' · '),'row'));
  $.append(btn('Back',home));
}
function builtFromBrief(m: any){
  $.innerHTML='';
  $.append(el('h2',`Built ${m.built.length} asset(s)`));
  $.append(el('p',m.match.why));
  if(m.read)$.append(el('p',
    `Read as ${m.read.type} · ${m.read.formats} formats · ${m.read.categories} categories · `
    +`${m.read.sends} email send(s) · ${m.read.concepts} social concept(s) · `
    +`phases ${m.read.phases.join(', ')}`,'row'));
  // The brief numbers its own sends, so the run can be marked against them.
  const e=m.read&&m.read.emails;
  if(e&&e.declared)$.append(el('p',
    e.missing.length
      ?`Emails: brief declares ${e.declared} (E1–E${e.declared}), ${e.placed} built — `
        +`${e.missing.join(', ')} missing. Something was not read.`
      :`Emails: brief declares ${e.declared}, ${e.placed} built — all accounted for.`,
    e.missing.length?'bad':'ok'));
  $.append(el('p',`Set in ${m.font}. The brief said: ${m.brief.offer}`
    +(m.brief.code?` · code ${m.brief.code}`:'')+(m.brief.duration?` · ${m.brief.duration}`:'')+'.','row'));
  if(m.brief.placeholders.length){
    $.append(el('h2','Filled in, not found'));
    for(const p of m.brief.placeholders)$.append(el('p','• '+p,'row'));
  }
  for(const b of m.built){
    $.append(el('h2',b.format));
    $.append(btn('Show '+b.format,()=>send({type:'focus',nodeId:b.nodeId})));
    for(const n of b.notes)$.append(el('p','• '+n,'row'));
  }
  if(m.skipped.length){
    $.append(el('h2','Not built'));
    for(const s2 of m.skipped)$.append(el('p','• '+s2,'bad'));
  }
  $.append(btn('Back',home));
}
function stored(m: any){
  $.innerHTML='';
  $.append(el('h2',m.kept.length?`Stored ${m.kept.length} asset(s) from ${m.campaign}`:'Stored boards'));
  for(const k of m.kept)
    $.append(el('p',`• ${k.format} — ${k.nodes} nodes, ${Math.round(k.bytes/1024)} KB`,'row'));
  if(m.full)$.append(el('p',m.full,'bad'));
  if(m.skippedTotal){
    $.append(el('h2',`${m.skippedTotal} item(s) skipped`));
    $.append(el('p','Page furniture: headings, the pasted brief, loose rectangles and stray vectors. Every frame with something in it was stored, whatever its size.','row'));
    for(const s2 of m.skipped)$.append(el('p','• '+s2,'row'));
  }
  $.append(el('h2','Everything stored'));
  if(!m.index.length)$.append(el('p','Nothing yet.','bad'));
  const by: Record<string,string[]>={};
  for(const r of m.index){(by[r.campaign]=by[r.campaign]||[]).push(r.format)}
  for(const c of Object.keys(by))$.append(el('p',`${c}: ${by[c].join(', ')}`,'row'));
  $.append(btn('Back',home));
}
window.onmessage = (e: MessageEvent) => {const m=e.data.pluginMessage;if(!m)return;

  if(m.type==='scanned')scanned(m);
  else if(m.type==='done')done(m);
  else if(m.type==='progress'){$.innerHTML='';$.append(el('h2','Working…'),el('p',m.message))}
  else if(m.type==='briefRead')briefRead(m);
  else if(m.type==='builtFromBrief')builtFromBrief(m);
  else if(m.type==='stored')stored(m);
  else if(m.type==='pursuits'){lastPursuits=m.pursuits||[];home()}
  else if(m.type==='error'){$.innerHTML='';$.append(el('h2','Stopped'),el('p',m.message,'bad'),btn('Back',home))}};
home();
