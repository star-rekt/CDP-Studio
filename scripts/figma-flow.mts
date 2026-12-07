/** Adds Figma's auto layout to frames compiled before the pull kept it (scripts/figma-pull.ts now writes it):
 *  each frame's layout.json gets its layers' `flow` and `item` from the frame's captured node tree
 *  (src/render/figma-model/data, scripts/figma-capture.mjs) -- the same REST fields, matched by node id.
 *  Nothing else in layout.json changes. Re-runnable.
 *
 *    node scripts/figma-flow.mts            (every frame)
 *    node scripts/figma-flow.mts --check    (exit 1 when a frame's layout.json is missing what the capture has) */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { flowOf, itemOf, type FlowNode } from '../src/render/figma/flowOf.ts';
import type { FigmaFlow, FigmaLayout } from '../src/render/figma/layout.ts';

type N = FlowNode & { id: string; children?: N[] };
const FRAMES = join(process.cwd(), 'src/render/templates/cdp-campaigns/frames');
const DATA = join(process.cwd(), 'src/render/figma-model/data');
const check = process.argv.includes('--check');

// Every captured node, by id, with its parent node.
const nodes = new Map<string, { n: N; up: N | null }>();
for (const f of readdirSync(DATA).filter(x => x.endsWith('.json'))) {
  const walk = (n: N, up: N | null) => { if (!nodes.has(n.id)) nodes.set(n.id, { n, up }); for (const c of n.children ?? []) walk(c, n); };
  walk(JSON.parse(readFileSync(join(DATA, f), 'utf8')).document, null);
}

let stale = 0;
for (const dir of readdirSync(FRAMES)) {
  const file = join(FRAMES, dir, 'layout.json');
  const raw = readFileSync(file, 'utf8'), layout = JSON.parse(raw) as FigmaLayout;
  if (!nodes.has(layout.source.node)) { console.log(`${dir}: no capture of ${layout.source.node} -- skipped`); continue; }
  // A capture's auto layout is only trusted where it reproduces the template: laid out by its padding, gap and
  // alignment, each of the template's own children (their sizes as the template has them) must land where the
  // template draws it, within 1 px. A board edited in Figma after the template was compiled (a block grown, a
  // spacing changed) fails this and keeps its fixed places.
  const kids = new Map<string, string[]>();
  for (const [id, l] of Object.entries(layout.layers)) if (l.parent && l.visible) kids.set(l.parent, [...(kids.get(l.parent) ?? []), id]);
  const absolute = (id: string) => { const hit = nodes.get(id); return !!hit && hit.n.layoutPositioning === 'ABSOLUTE'; };
  const reproduces = (id: string, f: FigmaFlow) => {
    const l = layout.layers[id];
    if (!l.visible || l.turn) return true;            // not drawn, or not laid out in flow (a turned frame keeps its children)
    if (f.wrap !== undefined) return false;           // wrapping rows: not checked here, kept fixed
    const flowing = (kids.get(id) ?? []).map(k => layout.layers[k]).filter((k, i) => !absolute((kids.get(id) ?? [])[i]));
    if (!flowing.length) return true;
    const row = f.dir === 'H', [pt, pr, pb, pl] = f.pad;
    const along = (k: { w: number; h: number }) => row ? k.w : k.h, across = (k: { w: number; h: number }) => row ? k.h : k.w;
    const at = (k: { x: number; y: number }) => row ? [k.x - l.x, k.y - l.y] : [k.y - l.y, k.x - l.x];
    const [s0, s1, c0, c1] = row ? [pl, pr, pt, pb] : [pt, pb, pl, pr];
    const inner = along(l) - s0 - s1, sum = flowing.reduce((t, k) => t + along(k), 0);
    const lone = flowing.length === 1 && f.main === 'SPACE_BETWEEN';
    let gap = f.gap, pos = s0;
    if (f.main === 'SPACE_BETWEEN' && !lone) gap = (inner - sum) / (flowing.length - 1);
    const total = sum + gap * (flowing.length - 1);
    if (f.main === 'CENTER' || lone) pos += (inner - total) / 2; else if (f.main === 'MAX') pos += inner - total;
    return flowing.every(k => {
      const [m, c] = at(k), room = across(l) - c0 - c1;
      const want = f.cross === 'CENTER' ? c0 + (room - across(k)) / 2 : f.cross === 'MAX' ? c0 + room - across(k) : c0;
      const ok = Math.abs(m - pos) <= 1 && (f.cross === 'BASELINE' || Math.abs(c - want) <= 1 || Math.abs(across(k) - room) <= 1);
      pos += along(k) + gap;
      return ok;
    });
  };
  let matched = 0, withFlow = 0;
  const differs: string[] = [];
  for (const [id, l] of Object.entries(layout.layers)) {
    delete l.flow; delete l.item;
    const hit = nodes.get(id); if (!hit) continue;
    matched++;
    const flow = flowOf(hit.n), item = itemOf(hit.n, hit.up);
    if (flow && !reproduces(id, flow)) { differs.push(`${id} "${l.name.slice(0, 30)}"`); continue; }
    if (flow) { l.flow = flow; withFlow++; }
    if (item) l.item = item;
  }
  const indent = /^\{\n( +)"/.exec(raw)?.[1].length ?? 1;
  const text = `${JSON.stringify(layout, null, indent)}\n`;
  if (text !== raw) {
    if (check) { stale++; console.log(`${dir}: out of date`); }
    else writeFileSync(file, text);
  }
  console.log(`${dir}: ${matched}/${Object.keys(layout.layers).length} layers matched, ${withFlow} with auto layout`
    + (differs.length ? `; ${differs.length} kept fixed (its auto layout doesn't reproduce the template): ${differs.slice(0, 4).join(', ')}${differs.length > 4 ? ', …' : ''}` : ''));
}
if (check && stale) process.exit(1);
