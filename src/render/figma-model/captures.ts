/** The captured Figma frames (./data/<slug>.json, scripts/figma-capture.mjs) by the board node a lab
 *  design is made from (DESIGNS[].node, designs.ts): which designs the Figma-model renderer draws,
 *  and their captures loaded on first use (12 MB across all of them, so never all at once). */
import { useEffect, useState } from 'react';
import { pending } from '../../edit/cutout';
import type { Captured } from './FigmaModel';

// Under plain Node (the check scripts run through tsx, not Vite) there is no glob: nothing is captured there.
let FILES: Record<string, () => Promise<{ default: Captured }>> = {};
try { FILES = import.meta.glob<{ default: Captured }>('./data/*.json'); } catch { /* not under Vite */ }

/** Two captures were saved under a name of their own, not `<name>--<node>`. */
const NAMED: Record<string, string> = { '2015:14558': 'poc-goggles-email', '2:9769': 'rossignol-email' };

/** The capture's slug for a board node ('1:5327'), or undefined when the lab design has none. */
export function slugOfNode(node: string): string | undefined {
  const tail = `--${node.replace(':', '-')}`;
  const slug = Object.keys(FILES).map(k => k.slice('./data/'.length, -'.json'.length)).find(s => s.endsWith(tail));
  return slug ?? (NAMED[node] && `./data/${NAMED[node]}.json` in FILES ? NAMED[node] : undefined);
}

const loaded = new Map<string, Promise<Captured>>();
export function loadCapture(slug: string): Promise<Captured> {
  if (!loaded.has(slug)) {
    const load = FILES[`./data/${slug}.json`];
    loaded.set(slug, load ? load().then(m => m.default) : Promise.reject(new Error(`no captured frame ${slug}`)));
  }
  return loaded.get(slug)!;
}

const have = new Map<string, Captured>();
/** A capture, once loaded (null until then). While it loads the page counts as busy, so an export waits (server/shot.ts SETTLED). */
export function useCapture(slug: string | undefined): Captured | null {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!slug || have.has(slug)) return;
    let live = true;
    pending(1);
    loadCapture(slug).then(c => { have.set(slug, c); if (live) tick(n => n + 1); }, () => {}).finally(() => setTimeout(() => pending(-1), 80));  // after the frame has mounted and counted itself
    return () => { live = false; };
  }, [slug]);
  return slug ? have.get(slug) ?? null : null;
}
