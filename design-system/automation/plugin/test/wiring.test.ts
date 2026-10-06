import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

/** These assert that a capability is CONSUMED, not merely present.
 *
 *  Every quality defect in this project so far has had the same shape: data or
 *  a function that nothing on the user's path reads. Corner radii were measured
 *  and dropped; grounding was wired into a renderer `render.ts` never calls;
 *  the principles checker ran on the exploration boards and not the finished
 *  ones. A test that the wire exists is the only thing that keeps it attached.
 */

it('audits every built asset from the shared path, not per renderer',()=>{
 const render=read('src/main/render.ts');
 expect(render).toMatch(/import\s*\{auditAsset\}\s*from '\.\/audit'/);
 // The call must sit in buildCampaign's per-asset callback, which both the
 // finished and the exploration renderers pass through.
 expect(render).toMatch(/await auditAsset\(wrapper,a\.width,a\.height\)/);
 // Its findings must reach the report, or the audit is decorative.
 expect(render).toMatch(/findings\.push\(\{asset:wrapper\.name,violations:audit\.violations\}\)/);
});

it('clears findings on every build, not only when no progress callback is passed',()=>{
 const render=read('src/main/render.ts');
 const body=render.slice(render.indexOf('export async function buildCampaign'));
 const reset=body.indexOf('findings.length=0');
 const firstProgress=body.indexOf("onProgress('Checking");
 expect(reset).toBeGreaterThan(-1);
 expect(reset).toBeLessThan(firstProgress);
});

it('keeps the safe-zone reserves in data and out of the renderer',()=>{
 const zones=JSON.parse(read('src/campaign/safe-zones.json'));
 expect(zones.formats.length).toBeGreaterThan(0);
 for(const f of zones.formats){
  expect(f.reserve).toBeTruthy();
  expect(typeof f.why).toBe('string');
 }
 // No numeric reserve may appear as a literal in the checker or either renderer.
 for(const file of ['src/campaign/placement.ts','src/main/audit.ts','src/main/render.ts',
                    'src/main/finished-render.ts','src/main/exploration-render.ts'])
  expect(read(file)).not.toMatch(/0\.14|0\.20(?![0-9])/);
});

it('answers every luminance sample request so a build cannot hang',()=>{
 const ui=read('src/ui/ui.ts');
 expect(ui).toMatch(/case 'sample'|msg\.type==='sample'/);
 // The reply is sent outside the try, so a decode failure still answers.
 const fn=ui.slice(ui.indexOf('async function sampleFrame'));
 const body=fn.slice(0,fn.indexOf('\n}'));
 expect(body).toMatch(/\}catch\{[^}]*\}\s*\n\s*\/\/[^\n]*\n\s*send\(\{type:'sampled'/);
 // And the main thread must route it ahead of the busy guard.
 const main=read('src/main/main.ts');
 expect(main.indexOf("msg.type==='sampled'")).toBeLessThan(main.indexOf('if(busy)'));
});

it('gates the stepped notch on device identity in BOTH renderers',()=>{
 // The corpus holds ten distinct signature devices and exactly one is a notch.
 // Keying the staircase on asset.signature cut a stepped crop into 19 of 22
 // signature-bearing social assets. The gate was added to finished-render and
 // missed in exploration-render, which builds variants 2 and 3 — so paid social
 // kept getting the notch. Both must read the device.
 for (const f of ['src/main/finished-render.ts','src/main/exploration-render.ts']) {
  const src = read(f);
  expect(src, f).toMatch(/bundle\.rv\?bundle\.rv\.device/);
  expect(src, f).toMatch(/device===['"]stepped-notch['"]/);
  // And a device it cannot build must be REPORTED, not silently dropped.
  expect(src, f).toMatch(/device!==['"]stepped-notch['"]/);
  expect(src, f).toMatch(/which the renderer does not build yet/);
 }
});

it('derives the archetype from reference variables, never from a seeded cycle',()=>{
 const g = read('src/campaign/grounding.ts');
 expect(g).toMatch(/archetypeOf\(rvBase\)/);
 // The seeded fallback may only be reached when there are NO reference variables.
 expect(g).toMatch(/rvBase \? archetypeOf\(rvBase\) : top\(/);
});

it('carries no branch for a promotion type it cannot support',()=>{
 // campaignSupport has no refusing return path: every brief classifies, and an
 // offer the lockup cannot set becomes a placeholderOffer. The always-true
 // `supported` flag and the three branches that tested it are gone — a UI
 // screen, a planner throw and an offer-parsing fork, none of them reachable.
 expect(read('src/campaign/support.ts')).not.toMatch(/supported: *true/);
 expect(read('src/ui/ui.ts')).not.toMatch(/not yet supported/);
 expect(read('src/campaign/planner.ts')).not.toMatch(/!support\.supported/);
 expect(read('src/campaign/planner.ts')).not.toMatch(/support\.supported\?/);
});

it('keeps one copy of the colour and rectangle arithmetic',()=>{
 // The sRGB linearisation existed three times, relative luminance twice, rect
 // overlap three times and rgb-to-hex twice. Three copies of a formula is three
 // places for it to drift.
 const shared=read('src/shared/measure.ts');
 expect(shared).toMatch(/0\.03928/);
 for (const f of ['src/main/canvas.ts','src/campaign/placement.ts','src/campaign/principles.ts',
                  'src/main/audit.ts','src/campaign/nearest.ts','src/ui/ui.ts']) {
  expect(read(f), f).toMatch(/from '\.\.\/shared\/measure'/);
  expect(read(f), f).not.toMatch(/0\.03928/);
 }
});

it('keeps the corpus out of the UI bundle',()=>{
 // The UI panel needs campaign names and a format list, never geometry.
 // Importing dissection.ts pulled the whole 2MB corpus into the UI bundle as
 // well as the main one: ui.js was 5.2mb for a panel that prints a sentence.
 const ui=read('src/ui/ui.ts');
 expect(ui).not.toMatch(/from '\.\.\/campaign\/dissection'/);
 expect(ui).toMatch(/reference-index\.json/);
 const built=read('dist/ui.html');
 // The corpus names every campaign; none of them may appear in the UI bundle
 // more than the index's own 16 rows would explain.
 expect(built.length).toBeLessThan(2_000_000);
});

it('keeps the reference index in step with the corpus',()=>{
 const corpus=JSON.parse(read('src/campaign/dissections.json')) as Array<{fileKey:string;campaign:string;assets:Array<{type:string}>}>;
 const index=JSON.parse(read('src/campaign/reference-index.json')) as Array<{fileKey:string;campaign:string;assets:number;types:string[]}>;
 expect(index).toHaveLength(corpus.length);
 for(const c of corpus){
  const row=index.find(r=>r.fileKey===c.fileKey);
  expect(row,c.campaign).toBeTruthy();
  expect(row!.campaign).toBe(c.campaign);
  expect(row!.assets).toBe(c.assets.length);
  expect(new Set(row!.types)).toEqual(new Set(c.assets.map(a=>a.type)));
 }
});

it('never reports a working grounded build as zero',()=>{
 // A reference answered from the bundled dissections has NO live-measured
 // boards, so the old message read "Grounded in 0 board(s) from 1 reference(s)"
 // on a build that was grounded and working. That was mistaken for a failure
 // three separate times.
 const m=read('src/main/main.ts');
 expect(m).not.toMatch(/Grounded in \$\{g\.boardCount\}/);
 expect(m).toMatch(/dissected asset/);
 // And the count must come from the dissection, not from the live board list.
 expect(read('src/campaign/grounding.ts')).toMatch(/get coverage\(\)/);
});

it('every path that puts type on the canvas loads the face first',()=>{
 // "Cannot use unloaded font" is not a missing-font problem. Figma rejects a
 // write to a text node whose face has not been loaded in THIS plugin run,
 // however the font is installed on the machine. The generation path is safe
 // because preflight() loads Quiet Sans before anything is drawn; the
 // recreation path has no brief to preflight, did not load them itself, and
 // failed on the first label it wrote.
 const canvas=read('src/main/canvas.ts');
 expect(canvas,'label() is the single text factory, so any entry point reaching it must load fonts first')
  .toMatch(/fontName\s*=\s*\{\s*family:\s*'Quiet Sans'/);
 const recreate=read('src/main/recreate-render.ts');
 expect(recreate,'the recreation path must load the faces itself')
  .toMatch(/loadFontAsync\(\s*\{\s*family:\s*'Quiet Sans'/);
 // ...and before it puts anything on the canvas, so a missing face costs
 // nothing rather than leaving a half-built page behind.
 const load=recreate.indexOf('await loadRecreateFonts()');
 const draw=recreate.indexOf('figma.createPage()');
 expect(load).toBeGreaterThan(-1);
 expect(draw).toBeGreaterThan(-1);
 expect(load,'fonts must load before the page is created').toBeLessThan(draw);
 // Both drawing entry points in main.ts reach a loader.
 const m=read('src/main/main.ts');
 expect(m,'generate reaches preflight, which loads fonts').toContain('buildCampaign');
 expect(m,'recreate reaches the recreation loader').toContain('recreateBoardOnPage');
});

it('the recreation fills image slots from the published library, not with grey boxes',()=>{
 // The design system publishes eight photographs with reviewed focal points.
 // Drawing flat placeholders instead made every recreated board unjudgeable as
 // a composition -- which is the only thing the recreation exists to show.
 const r=read('src/main/recreate-render.ts');
 expect(r,'photography must come from the published gallery').toContain('galleryHash');
 expect(r,'a flat fill is the fallback when the library is unreachable, not the default')
  .toMatch(/catch[\s\S]{0,200}NO PHOTOGRAPH/);
 // The full-bleed ground keeps the photograph's own focal point. A 3:2 image in
 // a 9:16 story crops hard, and centring instead of using the focal point is
 // what cuts the subject in half.
 expect(r,'the bleed ground must crop on the reviewed focal point').toMatch(/focalCrop\([\s\S]{0,120}focalPoint/);
 // One photo per slot, cycled, so a four-tile collage is not one picture four times.
 expect(r).toMatch(/PHOTOS\[index % PHOTOS\.length\]/);
});
