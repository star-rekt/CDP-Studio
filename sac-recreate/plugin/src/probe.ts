/** Runs capture -> rebuild -> compare once, for verification outside the plugin
 *  UI. Same modules the plugin ships; only the trigger differs. */
import { capture, compare, fontsIn, countNodes } from './spec';
import { rebuildFrame } from './rebuild';

(globalThis as unknown as { __probe: (id: string) => Promise<unknown> }).__probe = async (id: string) => {
  const page = figma.root.children.find(p => p.id === '0:1')!;
  await figma.setCurrentPageAsync(page);
  const src = await figma.getNodeByIdAsync(id);
  if (!src || src.type !== 'FRAME') return { error: 'not a frame: ' + id };
  const spec = capture(src, null);
  const missing: string[] = [];
  for (const f of fontsIn(spec)) {
    try { await figma.loadFontAsync(f); } catch { missing.push(f.family + ' ' + f.style); }
  }
  if (missing.length) return { error: 'fonts did not load: ' + missing.join(', ') };
  // Built onto the SAME page, off to the side. Figma resets page context each
  // call and allows only one switch per call, so creating a page and switching
  // to it would be a second switch.
  const far = Math.max(...page.children.map(c => c.x + c.width)) + 4000;
  const { node, issues } = await rebuildFrame(spec, page, { x: far, y: 0 });
  const after = capture(node, null);
  const diffs = compare(spec, after);
  const byField: Record<string, number> = {};
  for (const d of diffs) byField[d.field] = (byField[d.field] ?? 0) + 1;
  const out = {
    name: spec.name, originalNodes: countNodes(spec), rebuiltNodes: countNodes(after),
    diffCount: diffs.length, byField,
    issues: issues.slice(0, 12).map(i => i.path + ': ' + i.what),
    sample: diffs.slice(0, 18).map(d => ({ p: d.path.slice(-60), f: d.field,
      a: JSON.stringify(d.original ?? null).slice(0, 70), b: JSON.stringify(d.rebuilt ?? null).slice(0, 70) })),
    rebuiltId: node.id, builtAt: [node.x, node.y],
  };
  return out;
};
