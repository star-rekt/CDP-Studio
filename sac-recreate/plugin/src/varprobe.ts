import { capture } from './spec';
import { propose, apply, palette } from './variations';
type U = { hex: string; paints: number; area: number; onText: number };
(globalThis as unknown as { __vp: (ids: string[]) => Promise<unknown> }).__vp = async (ids: string[]) => {
  const specs = [];
  for (const id of ids) {
    const n = await figma.getNodeByIdAsync(id);
    if (n && 'absoluteBoundingBox' in n) specs.push(capture(n as SceneNode, null));
  }
  const board = new Map<string, U>();
  for (const s of specs) palette(s, board);
  const bp: U[] = [...board.values()].sort((a, b) => b.area - a.area);
  return specs.map(spec => ({
    name: spec.name.slice(0, 28), size: [spec.w, spec.h], topLevel: (spec.children ?? []).length,
    variations: propose(spec, bp).map(v => {
      const r = apply(spec, v);
      return { name: v.name, changes: r.changes, warnings: r.warnings,
        explains: v.explains.slice(0, 190) };
    }),
  }));
};
