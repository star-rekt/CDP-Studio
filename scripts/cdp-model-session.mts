/** A CDP campaign built from another session's brief and files the way Studio's create flow builds one now: the sheet
 *  from the brief, then each lab-made asset assembled into its picked design (src/render/figma-model/session.ts, which
 *  also does the content read -- one Claude call -- and the files read, cached). Saved as a new session.
 *
 *    node scripts/vite-run.mjs scripts/cdp-model-session.mts <from-session> <new-session-id> [origin]
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSheet } from '../src/sheet/build.ts';
import { modelize } from '../src/render/figma-model/session.ts';
import type { Sheet } from '../src/sheet/types.ts';
import type { UserMedia } from '../src/model/userMedia.ts';

const [from, id, origin = 'http://localhost:5188'] = process.argv.slice(2);
const ROOT = process.cwd();
const src = JSON.parse(readFileSync(join(ROOT, 'data', 'sessions', `${from}.json`), 'utf8')) as Sheet;
const lib = JSON.parse(readFileSync(join(ROOT, 'data', 'media-library.json'), 'utf8'));
const library = (Array.isArray(lib) ? lib : lib.items) as UserMedia[];
const post = async <T,>(path: string, body: unknown): Promise<T> => {
  const r = await fetch(origin + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error ?? r.status); return j as T;
};
let sheet: Sheet = { ...buildSheet(src.brief.text, 'cdp_campaigns', `${src.name} (Figma designs)`, src.brief.html, src.brief.ai, src.plan), ...(src.media?.length ? { media: src.media } : {}) };
sheet = { ...sheet, id };
sheet = await modelize(sheet, library, { pick: true, post, say: s => console.log(' ', s) });
const r = await fetch(`${origin}/api/sessions/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sheet) });
console.log('saved', id, r.status);
for (const a of sheet.assets) { const m = sheet.edits.model?.[a.id]; console.log(`${a.id}: variant ${a.variant}${m ? ` -> ${m.slug}; needs ${m.needs.length}` : ' (coded)'}`); }
console.log('picks:', JSON.stringify(Object.fromEntries(Object.entries(sheet.edits.modelPick ?? {}).map(([k, v]) => [k, { best: v.best, runnerUp: v.runnerUp, forced: v.forced }]))));
