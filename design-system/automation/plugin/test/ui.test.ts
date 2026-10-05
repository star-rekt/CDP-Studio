// @vitest-environment jsdom
import {beforeEach,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import corpus from '../src/campaign/dissections.json';
const VERSION=JSON.parse(readFileSync('package.json','utf8')).version;
const brief=readFileSync('docs/fixtures/chilly20-brief.md','utf8');
const click=(text:string)=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent===text);expect(b).toBeTruthy();b!.click();};
const receive=(msg:unknown)=>window.onmessage?.call(window,new MessageEvent('message',{data:{pluginMessage:msg}}));
beforeEach(async()=>{vi.restoreAllMocks();vi.resetModules();document.body.innerHTML='<div id="app"></div>';vi.spyOn(window,'postMessage').mockImplementation(()=>{});window.eval(readFileSync('dist/ui.html','utf8').match(/<script>([\s\S]*?)<\/script>/)![1]);receive({type:'init',hasToken:false,host:'www.wrike.com'});});
it('pasted brief reaches local generation without token or network',()=>{const network=vi.spyOn(globalThis,'fetch');const area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');expect(document.body.textContent).toContain('Review campaign');click('Review output checklist');click('Build three alternatives');const messages=vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage);expect(messages.find(m=>m.type==='generate')?.draft.briefText).toBe(brief);expect(network).not.toHaveBeenCalled();expect(document.querySelectorAll('button:disabled').length).toBeGreaterThan(0);});
it('offers token + link independently of pasting, with no model settings',()=>{expect(document.body.textContent).toContain('Wrike API + brief link');click('Add Wrike API token');expect(document.querySelector('input[type=password]')).toBeTruthy();expect(document.body.textContent).not.toMatch(/Claude|Anthropic|pairing|MCP/i);});
it('keeps the brief after opening settings and returning',()=>{const area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Add Wrike API token');click('Back');expect(document.querySelector('textarea')!.value).toBe(brief);});
it('reports failed font checks and lets the user edit without resubmitting automatically',()=>{const area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');click('Review output checklist');click('Check library and fonts');receive({type:'error',message:'Quiet Sans missing'});expect(document.body.textContent).toContain('Quiet Sans missing');expect(document.querySelectorAll('button:disabled')).toHaveLength(0);});
it('shows extracted values and optional collapsed editing without asking the user to retype them',()=>{
 const area=document.querySelector('textarea')!;area.value=brief.replace(/^#{1,6} (.+)$/gm,'**$1**').replace(/\n/g,'\n\n');area.dispatchEvent(new Event('input'));click('Read pasted brief');
 const fields=[...document.querySelectorAll('details')].find(d=>d.querySelector('summary')?.textContent==='Edit campaign details (optional)')!;
 expect(fields.open).toBe(false);const values=[...fields.querySelectorAll('input')].map(i=>i.value);expect(values).toEqual(expect.arrayContaining(['20%','CHILLY20','10/2 - 10/5','Shop Extra 20% Off']));
 expect(document.body.textContent).toContain('You do not need to type them again');click('Review output checklist');expect(document.body.textContent).toContain('Output checklist');
});
it('lets the user shuffle styles locally and submits the chosen reproducible seed',()=>{
 const area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');
 const seed=()=>[...document.querySelectorAll('label')].find(l=>l.textContent?.includes('Style seed'))!.querySelector('input')!;
 const original=seed().value,before=document.body.textContent;click('Shuffle layouts');expect(document.body.textContent).not.toBe(before);expect(seed().value).not.toBe(original);const selected=seed().value;click('Review output checklist');click('Build three alternatives');
 const messages=vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage);expect(messages.find(m=>m.type==='generate')?.draft.fields.styleSeed).toBe(selected);
});
it('shows mobile coverage, selected social formats and artwork controls before generation',()=>{
 const area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');
 expect(document.querySelectorAll('input[type=file]').length).toBeGreaterThanOrEqual(10);
 const social=[...document.querySelectorAll('fieldset input[type=checkbox]')] as HTMLInputElement[];expect(social).toHaveLength(3);expect(social.every(c=>c.checked)).toBe(true);
 click('Review output checklist');expect(document.body.textContent).toContain('47 exports and 7 context previews');expect(document.body.textContent).toContain('Mobile');
});
it('blocks malformed requested emails in the UI before submitting any generation',()=>{
 const area=document.querySelector('textarea')!;area.value=readFileSync('docs/fixtures/autumn20-brief.txt','utf8').replace(/^E\d+: .+$/gm,'Unknown send');area.dispatchEvent(new Event('input'));click('Read pasted brief');click('Review output checklist');expect(document.body.textContent).toContain('Build blocked');click('Build three alternatives');expect(vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage).some(m=>m.type==='generate')).toBe(false);
});
it('offers visible jump buttons for named board sections after generation',()=>{
 receive({type:'result',report:{status:'built-needs-review',pageId:'1:1',created:[],warnings:[],unresolved:[],sections:[{nodeId:'1:2',name:'01 · Mobile screens'},{nodeId:'1:3',name:'05 · Email · Mobile'}]}});
 expect(document.body.textContent).toContain('Jump to a section');click('01 · Mobile screens');
 expect(vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage)).toContainEqual({type:'focus',nodeId:'1:2'});
});
it('distinguishes completed outputs from partial artwork and links to the retained frame',()=>{
 receive({type:'result',report:{status:'partial',pageId:'1:1',created:[],incomplete:[{nodeId:'1:9',name:'Desktop Home'}],warnings:['Image dimensions not available'],unresolved:[],sections:[{nodeId:'1:2',name:'Screen mockups'}]}});
 expect(document.body.textContent).toContain('0 completed frames; 1 partial frame(s) retained');expect(document.body.textContent).toContain('Generation did not finish');
 click('INCOMPLETE · Desktop Home');expect(vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage)).toContainEqual({type:'focus',nodeId:'1:9'});
});
it('builds Spend & Save with a placeholder offer rather than refusing',()=>{
 const area=document.querySelector('textarea')!;
 area.value=readFileSync('docs/fixtures/autumn20-brief.txt','utf8')
  .replace(/^Sale Type.*$/m,'Sale Type: Spend & Save');
 area.dispatchEvent(new Event('input'));click('Read pasted brief');
 // Accepted, with the placeholder stated on the review screen.
 // The 'Campaign type not yet supported' screen is gone: campaignSupport has no
 // refusing return path, so the branch that rendered it was unreachable.
 expect(document.body.textContent).not.toContain('Campaign type not yet supported');
 expect(document.body.textContent).toContain('Spend & Save');
});
it('accepts the legacy CAMPFIRE20 brief through the UI without manual field repairs',()=>{
 const brief=readFileSync('docs/fixtures/campfire20-brief.md','utf8'),area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');click('Review output checklist');
 expect(document.body.textContent).toContain('29 exports and 3 context previews');expect(document.body.textContent).toContain('Starter email · scope unconfirmed');expect(document.body.textContent).not.toContain('Build blocked');click('Build three alternatives');
 const sent=vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage).find(m=>m.type==='generate');expect(sent.draft.fields).toMatchObject({code:'CAMPFIRE20',offer:'20%',dates:'6/19–6/22'});
});

it('shows the installed exploration release and the three levels before generation',()=>{
 expect(document.body.textContent).toContain(VERSION);const area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');for(const name of ['Reference-led','Controlled recombination','High exploration'])expect(document.body.textContent).toContain(name);expect(document.body.textContent).not.toContain('2 · Photo / display offer');
});

// --- reference-board intake ------------------------------------------------
// The author's report was "the reference button returns pretty much nothing".
// It did run, and the reference did reach the build; what it did not do was
// leave any trace on screen -- status() appends to the root and home() calls
// root.replaceChildren(), so the message was written and then destroyed, and
// the panel the button sits in rebuilt itself collapsed.
const refBox=()=>[...document.querySelectorAll('textarea')].find(t=>t.getAttribute('aria-label')==='Reference board links') as HTMLTextAreaElement;
const briefBox=()=>[...document.querySelectorAll('textarea')].find(t=>t.getAttribute('aria-label')==='Pasted campaign brief') as HTMLTextAreaElement;
const refPanel=()=>[...document.querySelectorAll('details')].find(d=>d.querySelector('summary')?.textContent?.startsWith('Reference boards'))!;
const paste=(box:HTMLTextAreaElement,v:string)=>{box.value=v;box.dispatchEvent(new Event('input'));};
const WK3536='https://www.figma.com/design/6Bw7kac1iMSRaZLlNnPCeZ/SC26_0060?node-id=1-2';
const sent=()=>vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage);

it('reading a dissected reference link leaves a visible confirmation naming what it grounds',()=>{
 paste(refBox(),WK3536);click('Read reference boards');
 const note=document.getElementById('status');
 expect(note,'the confirmation must survive the re-render it triggers').toBeTruthy();
 expect(note!.textContent).toContain('SC26_0060 Wk35-36 Bump');
 expect(note!.textContent).toContain('hero-desktop');
 expect(note!.textContent).toContain('cplp-tile');
 // RETARGETED. This asserted the confirmation names what the entry did NOT
 // dissect. That clause came from coverage.notDissected, and it existed because
 // the entry recorded nine of the file's 97 top-level nodes. Every top-level
 // node of every page is dissected now, coverage.notDissected is gone from all
 // sixteen entries, and the clause must NOT appear -- a reference with no gap
 // may not be reported as having one.
 expect(note!.textContent).not.toContain('not dissected in this build');
 // The formats that clause used to name are in the list instead.
 for(const t of ['email-body','email-hero','hero-mobile','cover','gt','cb','text-link','category-steal'])
  expect(note!.textContent).toContain(t);
 // And the panel it lives in stays open, so the summary is readable.
 expect(refPanel().open).toBe(true);
 // 9 assets became 98: the file's 97 top-level nodes plus the nested 1200x1395
 // email hero 14:2204 the earlier pass had measured. Each format is named once
 // now, so the count of nodes and the count of formats are reported apart.
 // The count is DERIVED: it grows with every dissection pass, and pinning it
 // made the test fail on data improvements rather than on behaviour.
 {const c=(corpus as Array<{campaign:string;assets:unknown[]}>).find(x=>x.campaign.startsWith('SC26_0060'))!;
  expect(refPanel().querySelector('summary')!.textContent).toContain(`${c.assets.length} dissected assets in `);}
});

it('needs no Figma token for any campaign the plugin already carries',()=>{
 const keys=JSON.parse(readFileSync('src/campaign/dissections.json','utf8')).map((d:{fileKey:string})=>d.fileKey);
 expect(keys.length).toBeGreaterThan(1);
 paste(refBox(),keys.map((k:string)=>`https://www.figma.com/design/${k}/ref`).join('\n'));
 const network=vi.spyOn(globalThis,'fetch');click('Read reference boards');
 expect(document.getElementById('status')!.textContent).toContain("plugin's own dissections");
 // Recognition must not depend on the campaign carrying a hero-desktop.
 expect(document.getElementById('status')!.textContent).not.toContain('not dissected in this build —');
 expect(network).not.toHaveBeenCalled();
});

it('carries a link-added reference through to the generate message',()=>{
 paste(refBox(),WK3536);click('Read reference boards');
 paste(briefBox(),brief);click('Read pasted brief');click('Review output checklist');
 // Stated on the checklist, so the author sees the ground before building.
 expect(document.body.textContent).toContain('Grounded in');
 expect(document.body.textContent).toContain('SC26_0060 Wk35-36 Bump');
 click('Build three alternatives');
 const g=sent().find(m=>m.type==='generate');
 expect(g.references).toEqual([{fileKey:'6Bw7kac1iMSRaZLlNnPCeZ',name:'SC26_0060 Wk35-36 Bump',boards:[],scanned:0}]);
});

it('names a read reference that yielded no boards instead of dropping it',async()=>{
 receive({type:'token',token:'',figmaToken:'t'});
 // A known-format frame carrying no display type: findBoards counts it, so
 // `scanned` is 1, and measureBoard declines it, so `boards` is empty. That is
 // exactly the case the old code filtered away without a word.
 const file={name:'Some other file',document:{type:'DOCUMENT',name:'Document',absoluteBoundingBox:null,children:[
  {type:'CANVAS',name:'Page 1',absoluteBoundingBox:null,children:[
   {type:'FRAME',name:'Paid_1x1',absoluteBoundingBox:{x:0,y:0,width:1080,height:1080},
    relativeTransform:[[1,0,0],[0,1,0]],fills:[],children:[]}]}]}};
 vi.spyOn(globalThis,'fetch').mockResolvedValue({ok:true,status:200,json:()=>Promise.resolve(file)} as Response);
 paste(refBox(),'https://www.figma.com/design/ZZZZZZZZZZZZZZZZZZZZZZ/other');
 click('Read reference boards');
 await vi.waitFor(()=>expect(document.getElementById('status')!.textContent).toContain('Measured 0 board(s)'));
 const note=document.getElementById('status')!.textContent!;
 expect(note).toContain('Some other file');
 expect(note).toContain('1 frame(s) read');
 expect(note).toContain('none of them measured as a campaign board');
});

// --- reference intake boundaries -------------------------------------------
// The standing rule is that a bad or missing reference degrades precision and
// is reported; it never blocks the run and it never disappears quietly.

it('asks for a link instead of reporting a read when the box is empty',()=>{
 paste(refBox(),'   \n\n  ');click('Read reference boards');
 expect(document.getElementById('status')!.textContent).toContain('Add at least one board link');
 // Nothing was recorded, so the panel summary must not claim a reference.
 expect(refPanel().querySelector('summary')!.textContent).toBe('Reference boards');
 expect([...document.querySelectorAll('button')].some(b=>b.textContent==='Clear references')).toBe(false);
});

it('names a malformed link rather than failing silently, and recovers on the next read',()=>{
 const network=vi.spyOn(globalThis,'fetch');
 paste(refBox(),'http://www.figma.com/design/6Bw7kac1iMSRaZLlNnPCeZ/x');click('Read reference boards');
 expect(document.getElementById('status')!.textContent).toContain('HTTPS figma.com link');
 expect(network).not.toHaveBeenCalled();
 paste(refBox(),'nonsense');click('Read reference boards');
 expect(document.getElementById('status')!.textContent).toContain('complete Figma board link');
 // A typo is not a dead end: the same box, corrected, still reads.
 paste(refBox(),WK3536);click('Read reference boards');
 expect(document.getElementById('status')!.textContent).toContain('SC26_0060 Wk35-36 Bump');
 expect(network).not.toHaveBeenCalled();
});

it('records one reference for repeated links to the same file',()=>{
 paste(refBox(),[WK3536,'https://www.figma.com/design/6Bw7kac1iMSRaZLlNnPCeZ/again?node-id=9-9'].join('\n'));
 click('Read reference boards');
 paste(briefBox(),brief);click('Read pasted brief');click('Review output checklist');click('Build three alternatives');
 expect(sent().find(m=>m.type==='generate').references).toHaveLength(1);
});

it('reads a whole-file link with no node id',()=>{
 paste(refBox(),'https://www.figma.com/design/6Bw7kac1iMSRaZLlNnPCeZ/Wk35');click('Read reference boards');
 expect(document.getElementById('status')!.textContent).toContain('SC26_0060 Wk35-36 Bump');
});

it('keeps the dissected half of a mixed batch and counts the half it cannot read',()=>{
 const network=vi.spyOn(globalThis,'fetch');
 paste(refBox(),[WK3536,'https://www.figma.com/design/ZZZZZZZZZZZZZZZZZZZZZZ/other'].join('\n'));
 click('Read reference boards');
 const note=document.getElementById('status')!.textContent!;
 // Both halves are stated. Reporting only the failure read as total failure.
 expect(note).toContain('1 reference(s) recognised');
 expect(note).toContain('1 link(s) are not dissected in this build');
 expect(note).toContain('Figma token');
 // No token, so nothing was fetched -- and the recognised half still grounds.
 expect(network).not.toHaveBeenCalled();
 paste(briefBox(),brief);click('Read pasted brief');click('Review output checklist');click('Build three alternatives');
 expect(sent().find(m=>m.type==='generate').references)
  .toEqual([{fileKey:'6Bw7kac1iMSRaZLlNnPCeZ',name:'SC26_0060 Wk35-36 Bump',boards:[],scanned:0}]);
});

it('leaves an ungrounded build exactly as it was — no references key at all',()=>{
 paste(briefBox(),brief);click('Read pasted brief');click('Review output checklist');
 expect(document.body.textContent).not.toContain('Grounded in');
 click('Build three alternatives');
 const g=sent().find(m=>m.type==='generate');
 expect('references' in g).toBe(false);
 expect(Object.keys(g).sort()).toEqual(['draft','type']);
});

it('returns to an ungrounded build after the references are cleared',()=>{
 paste(refBox(),WK3536);click('Read reference boards');
 click('Clear references');
 expect(refPanel().querySelector('summary')!.textContent).toBe('Reference boards');
 paste(briefBox(),brief);click('Read pasted brief');click('Review output checklist');
 expect(document.body.textContent).not.toContain('Grounded in');
 click('Build three alternatives');
 expect('references' in sent().find(m=>m.type==='generate')).toBe(false);
});

it('never reports a dissected reference as zero boards',()=>{
 paste(refBox(),WK3536);click('Read reference boards');
 const summary=refPanel().querySelector('summary')!.textContent!;
 expect(summary).toContain('dissected asset');
 expect(summary).not.toMatch(/\b0 boards?\b/);
 paste(briefBox(),brief);click('Read pasted brief');click('Review output checklist');
 expect(document.body.textContent).not.toMatch(/Grounded in [^\n]*\b0 boards?\b/);
});

// 'Measure boards in this file' is the only intake that works with no Figma
// token at all, and it got the same home()-before-status() treatment. Nothing
// covered it, so a reversion there was invisible.
it('leaves a visible, open result after measuring boards in this file',()=>{
 click('Measure boards in this file');
 receive({type:'references',groups:[{fileKey:'local',name:'This file',scanned:3,boards:[
  {s:[1440,920],capH:0.163,bw:0.5,a:'collage',cr:[[0.8,0.8]],pl:[],lk:[],mg:0.06,ac:'#f14222',cs:'L',gr:0,rad:24,n:'Hero',cb:1}]}]});
 const note=document.getElementById('status');
 expect(note,'the local-measure confirmation must survive its own re-render').toBeTruthy();
 expect(note!.textContent).toContain('Measured 1 board(s) in this file');
 expect(refPanel().open).toBe(true);
});

it('keeps a linked reference loaded when measuring this file finds nothing',()=>{
 paste(refBox(),WK3536);click('Read reference boards');
 click('Measure boards in this file');
 receive({type:'references',groups:[{fileKey:'local',name:'This file',scanned:0,boards:[]}]});
 const note=document.getElementById('status')!.textContent!;
 expect(note).toContain('No campaign boards found on this page');
 expect(note).toContain('1 linked reference(s) are still loaded');
 expect(refPanel().open).toBe(true);
 paste(briefBox(),brief);click('Read pasted brief');click('Review output checklist');click('Build three alternatives');
 expect(sent().find(m=>m.type==='generate').references).toHaveLength(1);
});
