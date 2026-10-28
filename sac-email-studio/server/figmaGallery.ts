/** The SAC image gallery in Figma, as a photo library: thumbnails up front,
 *  the full image only when a designer actually picks one.
 *
 *  Reads one page of one file (every node on it with an image fill is a
 *  photo; its layer name carries its pursuit tags), renders a ~240px
 *  thumbnail of each in batches, and renders a full-size one (~3200px on the
 *  long edge) on demand. Everything is cached under DATA/figma-gallery and
 *  the listing is only rebuilt when the Figma file's version changes.
 *
 *  The token comes from FIGMA_TOKEN (sac-email-studio/.env in dev, gitignored).
 *  It is never written anywhere by this module and never sent to the studio. */
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DATA, ROOT } from './paths.ts';

try { process.loadEnvFile(join(ROOT, '.env')); } catch { /* no .env: FIGMA_TOKEN may come from the shell */ }

const FILE_KEY = 'ZbmNd04wAFBvGUpE7AQsKD';
const PAGE = '0:1';
const DIR = join(DATA, 'figma-gallery');
const INDEX = join(DIR, 'index.json');
const THUMB = 240, FULL = 3200;

// Words in a layer name that name a pursuit; everything else in the name is
// still a searchable tag, just not a filter chip.
export const PURSUITS = ['ski', 'snowboard', 'snow', 'swim', 'surf', 'paddle', 'kayak', 'water', 'hike',
  'camp', 'climb', 'bike', 'run', 'trail', 'fish', 'travel', 'lifestyle', 'gear'];

export type GalleryItem = { id: string; name: string; tags: string[]; pursuits: string[]; w: number; h: number };
type Index = { version: string; items: GalleryItem[] };

export class NoToken extends Error {}

const token = () => {
  const t = process.env.FIGMA_TOKEN?.trim();
  if (!t) throw new NoToken('Add FIGMA_TOKEN=… to sac-email-studio/.env and restart the studio.');
  return t;
};

async function api<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.figma.com/v1${path}`, { headers: { 'X-Figma-Token': token() } });
  if (!res.ok) throw new Error(`Figma ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

const fileOf = (id: string, kind: 'thumb' | 'full') => join(DIR, kind, `${id.replace(/[^0-9A-Za-z;-]/g, '-')}.jpg`);
export const validId = (id: string) => /^[0-9A-Za-z:;-]{1,80}$/.test(id);

async function save(path: string, data: Buffer | string) {
  await mkdir(join(path, '..'), { recursive: true });
  const pending = `${path}.${process.pid}.tmp`;
  await writeFile(pending, data);
  await rename(pending, path);
}

type Node = { id: string; name: string; visible?: boolean; children?: Node[];
  fills?: { type: string; visible?: boolean }[]; absoluteBoundingBox?: { width: number; height: number } };

function photosIn(node: Node, out: GalleryItem[] = []): GalleryItem[] {
  if (node.visible === false) return out;
  if (node.fills?.some(f => f.type === 'IMAGE' && f.visible !== false) && node.absoluteBoundingBox) {
    const tags = [...new Set(node.name.toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length > 1))];
    out.push({ id: node.id, name: node.name, tags, pursuits: tags.filter(t => PURSUITS.includes(t)),
      w: node.absoluteBoundingBox.width, h: node.absoluteBoundingBox.height });
    return out;
  }
  for (const child of node.children ?? []) photosIn(child, out);
  return out;
}

/** Renders `items` as JPEGs about `edge` px on their long side and saves
 *  them -- grouped by scale, 50 ids a request, since Figma renders one scale
 *  per call. */
async function render(items: GalleryItem[], edge: number, kind: 'thumb' | 'full') {
  const groups = new Map<number, GalleryItem[]>();
  for (const item of items) {
    const scale = Math.max(0.01, Math.min(4, +(edge / Math.max(item.w, item.h)).toFixed(2)));
    groups.set(scale, [...(groups.get(scale) ?? []), item]);
  }
  for (const [scale, group] of groups)
    for (let i = 0; i < group.length; i += 50) {
      const ids = group.slice(i, i + 50).map(item => item.id);
      const { images } = await api<{ images: Record<string, string | null> }>(
        `/images/${FILE_KEY}?ids=${encodeURIComponent(ids.join(','))}&format=jpg&scale=${scale}`);
      await Promise.all(ids.map(async id => {
        const url = images[id];
        if (!url) return;
        const res = await fetch(url);
        if (res.ok) await save(fileOf(id, kind), Buffer.from(await res.arrayBuffer()));
      }));
    }
}

let building: Promise<Index> | null = null;
let fresh: { at: number; index: Index } | null = null;

/** The gallery listing, rebuilt only when the Figma file has changed (and
 *  that only checked once a minute). */
export function list(): Promise<Index> {
  if (fresh && Date.now() - fresh.at < 60_000) return Promise.resolve(fresh.index);
  return building ??= (async () => {
    const cached: Index | null = await readFile(INDEX, 'utf8').then(JSON.parse).catch(() => null);
    const { version } = await api<{ version: string }>(`/files/${FILE_KEY}?depth=1`);
    if (cached?.version === version && cached.items.every(item => existsSync(fileOf(item.id, 'thumb')))) {
      fresh = { at: Date.now(), index: cached };
      return cached;
    }
    const { nodes } = await api<{ nodes: Record<string, { document: Node } | null> }>(
      `/files/${FILE_KEY}/nodes?ids=${encodeURIComponent(PAGE)}`);
    const page = nodes[PAGE]?.document;
    if (!page) throw new Error(`Page ${PAGE} not found in the Figma gallery file`);
    const items = photosIn(page);
    await render(items.filter(item => !existsSync(fileOf(item.id, 'thumb'))), THUMB, 'thumb');
    const index = { version, items };
    await save(INDEX, JSON.stringify(index));
    fresh = { at: Date.now(), index };
    return index;
  })().finally(() => { building = null; });
}

/** One image's bytes: its thumbnail, or its full render (fetched from Figma
 *  the first time it's asked for, then kept). */
export async function image(id: string, kind: 'thumb' | 'full'): Promise<Buffer | null> {
  const path = fileOf(id, kind);
  if (!existsSync(path)) {
    const item = (await list()).items.find(i => i.id === id);
    if (!item) return null;
    await render([item], kind === 'thumb' ? THUMB : FULL, kind);
  }
  return existsSync(path) ? readFile(path) : null;
}
