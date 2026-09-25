// @vitest-environment jsdom
import {beforeEach,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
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
 expect(document.body.textContent).toContain('Adjust image focal point');
 const social=[...document.querySelectorAll('fieldset input[type=checkbox]')] as HTMLInputElement[];expect(social).toHaveLength(3);expect(social.every(c=>c.checked)).toBe(true);
 click('Review output checklist');expect(document.body.textContent).toContain('47 exports and 7 context previews');expect(document.body.textContent).toContain('Mobile');
});
it('displays the selected gallery preview without remote image requests',()=>{
 const area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');
 const request=vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage).find(m=>m.type==='image-preview');expect(request).toBeDefined();receive({type:'image-preview',imageId:request.imageId,data:'data:image/jpeg;base64,abcd'});
 expect((document.getElementById('focal-preview') as HTMLImageElement).src).toBe('data:image/jpeg;base64,abcd');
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
it('explains unsupported Spend & Save before displaying irrelevant required Bump fields',()=>{
 const brief=readFileSync('docs/fixtures/spend-save-brief.txt','utf8'),area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');
 expect(document.body.textContent).toContain('Campaign type not yet supported');expect(document.body.textContent).toContain('Spend/Save: Spend $200 Save $40');expect(document.body.textContent).not.toContain('Complete campaign name');
 expect([...document.querySelectorAll('button')].some(b=>b.textContent==='Build three alternatives')).toBe(false);click('Back to brief');expect(document.querySelector('textarea')!.value).toBe(brief);
});
it('accepts the legacy CAMPFIRE20 brief through the UI without manual field repairs',()=>{
 const brief=readFileSync('docs/fixtures/campfire20-brief.md','utf8'),area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');click('Review output checklist');
 expect(document.body.textContent).toContain('29 exports and 3 context previews');expect(document.body.textContent).toContain('Starter email · scope unconfirmed');expect(document.body.textContent).not.toContain('Build blocked');click('Build three alternatives');
 const sent=vi.mocked(window.postMessage).mock.calls.map(c=>c[0].pluginMessage).find(m=>m.type==='generate');expect(sent.draft.fields).toMatchObject({code:'CAMPFIRE20',offer:'20%',dates:'6/19–6/22'});
});

it('shows the installed exploration release and the three levels before generation',()=>{
 expect(document.body.textContent).toContain('1.0.0-rc.13');const area=document.querySelector('textarea')!;area.value=brief;area.dispatchEvent(new Event('input'));click('Read pasted brief');for(const name of ['Reference-led','Controlled recombination','High exploration'])expect(document.body.textContent).toContain(name);expect(document.body.textContent).not.toContain('2 · Photo / display offer');
});
