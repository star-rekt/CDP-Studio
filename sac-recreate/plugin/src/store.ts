/** Keeping captured boards so a brief can reproduce them.
 *
 *  The plugin already reproduces a board faithfully -- that path is measured
 *  and works. What it could not do was reproduce one it was not currently
 *  looking at. This keeps the captures, so the eight boards are scanned once,
 *  in their own files, and are then available to every later run.
 *
 *  figma.clientStorage is per user and per plugin and survives across files,
 *  which is exactly the lifetime wanted. It is finite, so each asset is stored
 *  under its own key and the index is kept separately: a board with forty
 *  frames does not have to be read back to find out what is there.
 */
import type { NodeSpec } from './spec';
import REFS from './references.json';

const INDEX = 'sac.index.v1';
const keyFor = (campaign: string, format: string) => `sac.asset.v1.${campaign}|${format}`;

export type StoredRef = { campaign: string; format: string; w: number; h: number;
                          nodes: number; bytes: number; storedAt: string };

/** Every size the reference boards record, so a captured frame can be told
 *  what format it is by its dimensions rather than by its name -- SC26_0021
 *  names none of its 122 text nodes and its frames are called 'image'. */
const SIZES: { format: string; w: number; h: number }[] = (() => {
  const seen = new Set<string>(); const out: { format: string; w: number; h: number }[] = [];
  for (const b of (REFS as unknown as { boards: { assets: { format: string; size: [number, number] }[] }[] }).boards)
    for (const a of b.assets) {
      if (!a.size || a.size.length !== 2) continue;
      const k = `${a.format}|${a.size[0]}x${a.size[1]}`;
      if (seen.has(k)) continue;
      seen.add(k); out.push({ format: a.format, w: a.size[0], h: a.size[1] });
    }
  return out;
})();

/** What format a frame of this size is, if the references know one. */
export function formatOf(w: number, h: number): string | null {
  let best: { format: string; off: number } | null = null;
  for (const s of SIZES) {
    const off = Math.abs(s.w - w) / Math.max(s.w, 1) + Math.abs(s.h - h) / Math.max(s.h, 1);
    if (off < 0.02 && (!best || off < best.off)) best = { format: s.format, off };
  }
  return best ? best.format : null;
}

export async function index(): Promise<StoredRef[]> {
  return (await figma.clientStorage.getAsync(INDEX)) as StoredRef[] ?? [];
}

export async function put(campaign: string, format: string, spec: NodeSpec, nodes: number) {
  const bytes = JSON.stringify(spec).length;
  await figma.clientStorage.setAsync(keyFor(campaign, format), spec);
  const rest = (await index()).filter(r => !(r.campaign === campaign && r.format === format));
  rest.push({ campaign, format, w: Math.round(spec.w), h: Math.round(spec.h),
              nodes, bytes, storedAt: new Date().toISOString().slice(0, 10) });
  await figma.clientStorage.setAsync(INDEX, rest);
  return bytes;
}

export async function get(campaign: string, format: string): Promise<NodeSpec | null> {
  return (await figma.clientStorage.getAsync(keyFor(campaign, format))) as NodeSpec ?? null;
}

export async function clear() {
  for (const r of await index()) await figma.clientStorage.deleteAsync(keyFor(r.campaign, r.format));
  await figma.clientStorage.setAsync(INDEX, []);
}
