#!/usr/bin/env node
// sac — turns a brief plus reference board links into runnable Figma scripts.
//
// Two phases, because the Figma plugin API is only reachable from inside Figma.
// Node cannot call it, so the CLI emits scripts and consumes their output:
//
//   sac plan    breif.txt --like <urls> --out run/     -> run/01-measure-*.js
//   (run those in the plugin or use_figma, save the JSON)
//   sac compose run/ --measured run/measured.json      -> run/02-build.js
//
// Everything between is deterministic Node: no model tokens.

const fs = require('fs'), path = require('path');
const { parseBrief, assetPlan } = require('./brief.js');
const RI = require('../extractor/reference-intake.js');
const { Envelope } = require('../extractor/envelope.js');
const { emitEnv } = require('../extractor/emit-env.js');

const ROOT = path.resolve(__dirname, '../../..');
const REF = path.join(ROOT, 'design-system/automation/skills/sac-campaign-ui/references');
const DERIVED = path.join(ROOT, 'design-system/exploration/derived/derived-invariants.json');
const read = p => fs.readFileSync(p, 'utf8');

function argv(args) {
  const o = { _: [] };
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const k = args[i].slice(2);
      o[k] = (args[i + 1] && !args[i + 1].startsWith('--')) ? args[++i] : true;
    } else o._.push(args[i]);
  }
  return o;
}

// --- plan -------------------------------------------------------------------
function plan(a) {
  const brief = parseBrief(read(a._[1]));
  const refs = RI.parseRefs(String(a.like || '').split(',').map(s => s.trim()).filter(Boolean));
  const bad = refs.filter(r => r.error);
  const out = a.out || 'run';
  fs.mkdirSync(out, { recursive: true });

  const frames = assetPlan(brief);
  fs.writeFileSync(path.join(out, 'context.json'),
    JSON.stringify({ brief, refs, frames, targetFile: a.file || null }, null, 2));

  // One measure script per reference file: use_figma takes a single fileKey.
  const measure = read(path.join(__dirname, 'measure-template.js'));
  const written = [];
  for (const r of refs.filter(x => !x.error)) {
    const f = '01-measure-' + r.fileKey + '.js';
    fs.writeFileSync(path.join(out, f),
      measure.replace('__NODE_ID__', JSON.stringify(r.nodeId)));
    written.push({ file: f, fileKey: r.fileKey, name: r.name });
  }

  console.log('brief      ', brief.code, '·', brief.campaignType, '·', brief.dates);
  console.log('frames     ', frames.length, 'across', [...new Set(frames.map(f => f.placement))].length, 'placements');
  console.log('references ', refs.length - bad.length, 'ok' + (bad.length ? ', ' + bad.length + ' rejected' : ''));
  if (brief.duplicateEmailIds.length) console.log('WARNING    duplicate email ids in the brief:', brief.duplicateEmailIds.join('; '));
  for (const w of written) console.log('  run in Figma (fileKey ' + w.fileKey + '):', path.join(out, w.file));
  console.log('then       sac compose ' + out + ' --measured ' + out + '/measured.json');
  return 0;
}

// --- compose ----------------------------------------------------------------
function compose(a) {
  const dir = a._[1];
  const ctx = JSON.parse(read(path.join(dir, 'context.json')));
  const derived = JSON.parse(read(DERIVED));
  const count = Number(a.variants || 3);

  // measured.json: [{fileKey, name, boards}] -- one entry per reference file,
  // because a variant must draw its whole bundle from a single campaign.
  let groups = [];
  if (a.measured && fs.existsSync(a.measured)) {
    const m = JSON.parse(read(a.measured));
    groups = Array.isArray(m) && m.length && m[0].boards ? m
      : [{ fileKey: (ctx.refs[0] || {}).fileKey || 'ref', name: (ctx.refs[0] || {}).name, boards: Array.isArray(m) ? m : (m.boards || []) }];
    for (const g of groups) {
      const r = ctx.refs.find(x => x.fileKey === g.fileKey);
      if (r && !g.name) g.name = r.name;
    }
  }
  const boards = [].concat(...groups.map(g => g.boards));

  const SIZE = [1440, 920];
  let runEnv = null, v;
  if (boards.length) {
    runEnv = RI.buildRunEnvelope(groups, ctx.refs);
    v = RI.variantsPerReference(runEnv, count, SIZE);
  } else {
    // No references measured: fall back to the standing corpus rather than
    // refusing. Degrade, never block.
    const E = new Envelope(derived);
    v = E.variants({ campaignType: ctx.brief.campaignType, format: [1440, 920] }, count);
    v.why = 'No measured references supplied; grounded in the standing corpus instead.';
  }

  const env = emitEnv(derived, { campaignType: ctx.brief.campaignType, plateCluster: 'crisp' });
  const gallery = JSON.parse(read(path.join(REF, 'image-gallery.json')));
  const pick = pursuitsFor(ctx.brief.categories, gallery);
  const specs = v.variants.map((x, i) => toSpec(x, i, ctx, runEnv, pick, i));

  fs.writeFileSync(path.join(dir, 'run-envelope.json'),
    JSON.stringify({ runEnv, variants: v.variants, borrowed: v.borrowed || [], why: v.why }, null, 2));

  const script = 'const ENV=' + JSON.stringify(env) + ';\n'
    + 'const SPECS=' + JSON.stringify(specs, null, 1) + ';\n'
    + read(path.join(REF, 'build-core.js')) + '\n'
    + read(path.join(REF, 'build-hero.js')) + '\n'
    + 'const page=figma.createPage();page.name=' + JSON.stringify('SAC · ' + ctx.brief.saleName + ' · ' + count + ' variants') + ';\n'
    + 'await figma.setCurrentPageAsync(page);\n'
    + 'const {store,missing}=await harvest(page);\n'
    + 'const built=[];\n'
    + 'for(let i=0;i<SPECS.length;i++){const f=await buildHero(page,store,SPECS[i],i*1560,0);reconcile(f);built.push(f.id);}\n'
    + 'const ALT=' + JSON.stringify(pick.keys.slice(0, 6)) + ';\n'
    + 'const alternates=await addImageAlternates(page,ALT,1120);\n'
    + 'return JSON.stringify({page:page.id,built,alternates,missingWords:missing,'
    + 'audit:auditAll(page),typeOnlyWithoutTwin:auditAlternates(page)});\n';
  fs.writeFileSync(path.join(dir, '02-build.js'), script);

  console.log('grounded in', runEnv ? runEnv.boardsMeasured + ' measured boards' : 'the standing corpus');
  if (v.why) console.log('note       ', v.why);
  if (v.borrowed && v.borrowed.length) console.log('borrowed   ', v.borrowed.map(b => b.axis).join(', '));
  (v.sharedReferences || []).forEach(m => console.log('note       ', m));
  console.log('distinct   ', v.distinctness.ok);
  console.log('imagery    ', pick.keys.length, 'images from pursuits', pick.pursuits.join(', '));
  if (pick.unmatched.length) console.log('GAP         no imagery for:', pick.unmatched.join(', '));
  specs.forEach(s => {
    console.log('  ' + s.id);
    console.log('      cap ' + s.capRatio + ' · zoom ' + s.cropZoom + ' · ' + s.accent + ' · from ' + s.capSource);
    if (s.groundedNote) console.log('      note: ' + s.groundedNote);
  });
  console.log('wrote      ', path.join(dir, '02-build.js'), '(' + fs.statSync(path.join(dir, '02-build.js')).size + ' bytes)');
  if (fs.statSync(path.join(dir, '02-build.js')).size > 50000)
    console.log('WARNING     over the 50,000-char use_figma limit — run it through the plugin instead.');
  return 0;
}

// Categories in the brief map onto gallery pursuits. Anything with no pursuit
// is reported, not silently swapped for a stand-in.
const PURSUIT = { 'camp': ['camp'], 'hike': ['hike'], 'climb': ['climb'], 'clothing': ['general', 'hike'],
  'footwear': ['product-gear'], 'bike': ['general'], 'water': ['water-swim'], 'swim': ['water-swim'] };
function pursuitsFor(categories, gallery) {
  const imgs = gallery.images || gallery;
  const want = new Set(), unmatched = [];
  for (const c of categories) {
    const hit = Object.keys(PURSUIT).find(k => c.toLowerCase().includes(k));
    if (hit) PURSUIT[hit].forEach(p => want.add(p)); else unmatched.push(c);
  }
  if (!want.size) want.add('general');
  const keys = imgs.filter(i => want.has(i.pursuit)).map(i => i.componentKey);
  return { keys, pursuits: [...want], unmatched };
}

const ARCH = { 'full-bleed-subject-opposite': 'full-bleed', 'collage': 'collage', 'band': 'band',
  'saturated-field': 'saturated-field', 'flat-field-grain-type': 'flat-field' };
const HUE = { '#f14222': 'orange', '#79ac41': 'green', '#d79503': 'orange' };

function toSpec(v, i, ctx, runEnv, pick) {
  const arch = ARCH[v.archetype] || v.archetype || 'full-bleed';
  // The bundle is already coherent: cap height, crop window, accent and copy
  // side all come from one campaign at one format.
  const capRaw = typeof v.capHeight === 'number' ? v.capHeight
    : (v.capHeight && (v.capHeight.median || v.capHeight.seed)) || 0.163;
  const cap = capRaw;
  const capNote = v.reference
    ? (v.referenceName || v.reference) + ' @ ' + v.format + ' n=' + (v.boards || 0) + (v.widened ? ' (widened)' : '')
    : 'standing corpus';
  const win = typeof v.cropWindow === 'number' ? v.cropWindow : (v.cropWindow && v.cropWindow.median);
  const zoom = win ? RI.zoomForWindow(win, 1440, 920, 4096, 2731) : 1.2;
  return {
    id: [ctx.brief.saleName, 'HP Hero', 'v' + (i + 1), arch, v.lockupFamily || v.lockupVariant || 'B'].join(' · '),
    archetype: arch,
    lockup: /A-rotated|F1-split-numeral$/.test(v.lockupFamily || v.lockupVariant || '') ? 'A' : 'B',
    groundedNote: (v.notes || []).join('; ') || null,
    capRatio: Math.round((typeof cap === 'number' ? cap : 0.163) * 1000) / 1000,
    capSource: capNote,
    surface: arch === 'saturated-field' ? 'accent' : 'cream',
    accent: HUE[v.accent] || 'orange',
    grain: !!v.grain, tiles: 5, cropZoom: zoom,
    subjectSide: v.copySide === 'L' ? 'right' : 'left',
    // Rotate the start point so the three variants do not open on the same photo.
    pursuits: pick.keys.length
      ? Array.from({ length: 5 }, (_, k) => pick.keys[(i * 3 + k) % pick.keys.length]) : [],
    width: 1440, height: 920,
    groundedIn: v.referenceName || v.reference || v.groundedIn || 'standing corpus',
  };
}

const cmds = { plan, compose };
const a = argv(process.argv.slice(2));
const cmd = cmds[a._[0]];
if (!cmd) {
  console.log('usage:\n  sac plan <brief.txt> --like <url,url> [--file <key>] [--out run]\n  sac compose <dir> [--measured <json>] [--variants 3]');
  process.exit(1);
}
process.exit(cmd(a));
