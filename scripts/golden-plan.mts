/** The planned render, end to end for a saved campaign: its brief's files read (Claude, through the
 *  running studio's /ai/understand), its render plan asked (/ai/plan), checked (src/sheet/plan.ts),
 *  and written beside the session as <id>.plan.json -- the golden check reads that.
 *
 *    node scripts/vite-run.mjs scripts/golden-plan.mts <session id> [studio origin] [--new <id>]
 *
 *  With --new: a fresh campaign is built from that session's brief and files (as the Start screen
 *  would), planned, and saved as <id> with its plan applied -- what a designer would open. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { planOptions } from '../src/render/templates/cdp-campaigns/slots.ts';
import { applyPlan, checkPlan, planAssets, planFiles } from '../src/sheet/plan.ts';
import { buildSheet } from '../src/sheet/build.ts';
import { readCdpBrief } from '../src/model/cdpBrief.ts';
import type { FileRead, Sheet } from '../src/sheet/types.ts';

const args = process.argv.slice(2), at = args.indexOf('--new'), fresh = at >= 0 ? args.splice(at, 2)[1] : undefined;
const [id, origin = 'http://localhost:5188'] = args;
if (!id) { console.error('usage: golden-plan.mts <session id> [origin]'); process.exit(2); }
const DATA = join(process.cwd(), 'data');   // run from the repo root
const saved = JSON.parse(readFileSync(join(DATA, 'sessions', `${id}.json`), 'utf8')) as Sheet;
const sheet: Sheet = fresh ? { ...buildSheet(saved.brief.text, saved.templateId, saved.name.replace(/ \(.*\)$/, '') + ' (golden)', saved.brief.html),
  id: fresh, media: saved.media } : saved;
const lib = JSON.parse(readFileSync(join(DATA, 'media-library.json'), 'utf8'));
const library = (Array.isArray(lib) ? lib : lib.items) as { id: string; file: string; name: string; kind: string }[];
const post = async <T,>(path: string, body: unknown): Promise<T> => {
  const r = await fetch(origin + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? r.status);
  return j as T;
};

const facts = readCdpBrief(sheet.brief.text, sheet.name);
const mine = library.filter(m => (sheet.media ?? []).includes(m.id));
const products = facts.blocks.map(b => b.title).concat(facts.skus?.map(s => s.label ?? s.sku) ?? []).filter(Boolean);
let t = Date.now();
const u = await post<{ reads: FileRead[]; failed?: string }>('/ai/understand', { files: mine.map(m => ({ id: m.id, file: m.file, name: m.name })), products });
console.log(`understood ${u.reads.length}/${mine.length} files in ${Math.round((Date.now() - t) / 1000)}s${u.failed ? ` (failed: ${u.failed})` : ''}`);
const reads = Object.fromEntries(u.reads.map(r => [r.id, r]));
for (const m of mine) console.log(`  ${(reads[m.id]?.kind ?? '?').padEnd(9)} ${m.name.slice(0, 50).padEnd(50)} ${reads[m.id]?.product ?? ''} ${reads[m.id]?.about?.slice(0, 50) ?? ''}`);

const formats = [...new Set(sheet.assets.map(a => a.format))];
t = Date.now();
const r = await post<{ plan: Parameters<typeof checkPlan>[0] }>('/ai/plan', { brief: sheet.brief.text, brand: facts.brand,
  assets: planAssets(sheet), options: Object.fromEntries(formats.map(f => [f, planOptions(f)])), files: planFiles(sheet, library as never, reads) });
console.log(`planned in ${Math.round((Date.now() - t) / 1000)}s`);
const plan = checkPlan(r.plan, sheet, reads, facts.brand);
writeFileSync(join(DATA, 'sessions', `${fresh ?? id}.plan.json`), JSON.stringify({ raw: r.plan, plan }, null, 1));
if (fresh) writeFileSync(join(DATA, 'sessions', `${fresh}.json`), JSON.stringify(applyPlan(sheet, plan), null, 1));
const name = (fid: string) => library.find(m => m.id === fid)?.name.slice(0, 40) ?? fid;
for (const a of sheet.assets) {
  const p = plan.assets[a.id];
  console.log(`\n${a.id} -> ${p?.design}  (${p?.why ?? ''})`);
  for (const [s, f] of Object.entries(p?.pictures ?? {})) console.log(`   [pic] ${s} = ${name(f)} (${reads[f]?.kind})`);
  for (const [s, w] of Object.entries(p?.texts ?? {})) console.log(`   [txt] ${s} = ${w.slice(0, 70)}`);
}
console.log('\nwarnings:', plan.warnings, '\nquestions:', plan.questions);
