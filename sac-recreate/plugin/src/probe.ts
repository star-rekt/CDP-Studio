/** Verification harness. Same spec/rebuild modules the plugin ships; only the
 *  trigger and the font handling differ.
 *
 *  Where a face is not installed on the host, the spec is rewritten to a face
 *  that is, and the substitution is reported. Text metrics then differ by
 *  construction and are excluded from the verdict -- what this proves is
 *  GEOMETRY: that every node lands where it was captured. */
import { capture, compare, fontsIn, countNodes, type NodeSpec } from './spec';
import { rebuildFrame } from './rebuild';

function substitute(spec: NodeSpec, to: { family: string; style: string }) {
  for (const s of spec.segments ?? []) s.fontName = to;
  for (const c of spec.children ?? []) substitute(c, to);
}

(globalThis as unknown as { __probe: (id: string) => Promise<unknown> }).__probe = async (id: string) => {
  const src = await figma.getNodeByIdAsync(id);
  if (!src || !('absoluteBoundingBox' in src)) return { error: 'not a scene node: ' + id };
  const page = figma.currentPage;
  const spec = capture(src as SceneNode, null);

  const substituted: string[] = [];
  for (const f of fontsIn(spec)) {
    try { await figma.loadFontAsync(f); }
    catch { substituted.push(f.family + ' ' + f.style); }
  }
  if (substituted.length) {
    await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
    substitute(spec, { family: 'Inter', style: 'Regular' });
  }

  const far = Math.max(...page.children.map(c => c.x + c.width)) + 5000;
  const { node, issues } = await rebuildFrame(spec, page, { x: far, y: 0 });
  node.name = 'DELETE ME · probe ' + spec.name;
  const after = capture(node as SceneNode, null);
  const all = compare(spec, after);
  // Geometry only. Font substitution moves every text metric, so including
  // them would drown the thing being tested.
  const geom = all.filter(d => ['x', 'y', 'w', 'h'].includes(d.field));
  const worst = geom.map(d => ({ path: d.path.slice(-54), field: d.field,
    a: d.original as number, b: d.rebuilt as number,
    off: Math.round(Math.abs((d.original as number) - (d.rebuilt as number)) * 100) / 100 }))
    .sort((x, y) => y.off - x.off);
  const byField: Record<string, number> = {};
  for (const d of all) byField[d.field] = (byField[d.field] ?? 0) + 1;
  return {
    name: spec.name, substitutedFonts: substituted.slice(0, 6),
    originalNodes: countNodes(spec), rebuiltNodes: countNodes(after),
    totalDiffs: all.length, geometryDiffs: geom.length, byField,
    worstOffsets: worst.slice(0, 10),
    issues: issues.slice(0, 6).map(i => i.path.slice(-40) + ': ' + i.what),
    rebuiltId: node.id,
  };
};
