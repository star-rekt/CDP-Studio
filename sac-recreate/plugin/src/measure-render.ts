import { FORMATS, cropFor, cells, judge, regions, GRID, THRESHOLD,
         type Sample, type Verdict, type Format } from './safe-space';

/** Measures where each gallery photograph can carry type, per format, and draws
 *  the answer so it can be judged by eye as well as read as numbers.
 *
 *  The sampling itself is in the UI: decoding a PNG needs a canvas and only
 *  that thread has one. This side cuts the crop, exports it, asks, and draws.
 */

/** The published image pool. Keys come from the design system's catalogue; the
 *  focal points are the ones recorded with each photograph. */
export const POOL: { id: string; key: string; focus: { x: number; y: number } }[] = [
  { id: 'gallery-3-3',    key: 'dc7a38fbf00669376a7c7f70732638ed8e71de48', focus: { x: 0.38, y: 0.57 } },
  { id: 'gallery-35-7',   key: '3a7c03c1c55d17b442f5df5aa21b478664918c27', focus: { x: 0.50, y: 0.62 } },
  { id: 'gallery-113-2',  key: 'eb31f4f8a62e3491671e27b0bd6b5dabd74b0c16', focus: { x: 0.68, y: 0.60 } },
  { id: 'gallery-113-3',  key: 'b372d99aef8c8b3b9d4aa0df08a24240eeb579e9', focus: { x: 0.33, y: 0.55 } },
  { id: 'gallery-62-3',   key: 'f05ad6c969b4b941a6bb90a4be6e6e43b2371a7b', focus: { x: 0.50, y: 0.52 } },
  { id: 'gallery-288-3',  key: 'cc9a695166648276b5b359e7b27af1aaf895a06f', focus: { x: 0.55, y: 0.55 } },
  { id: 'gallery-288-9',  key: 'd0c0eebded4779cdf0881ce032f37a93b704b1d7', focus: { x: 0.50, y: 0.50 } },
  { id: 'gallery-389-22', key: '32482b4f2300b8104954c9cabe449a3bc963fd91', focus: { x: 0.55, y: 0.60 } },
];

const rgb = (h: string) => ({ r: parseInt(h.slice(1,3),16)/255, g: parseInt(h.slice(3,5),16)/255, b: parseInt(h.slice(5,7),16)/255 });
const paint = (h: string, opacity = 1): SolidPaint => ({ type: 'SOLID', color: rgb(h), opacity });

/** Find the first image fill under a node. */
function hashOf(n: BaseNode): string | null {
  let found: string | null = null;
  (function w(x: BaseNode) {
    if (found) return;
    if ('fills' in x && Array.isArray((x as GeometryMixin).fills))
      for (const f of (x as GeometryMixin).fills as Paint[])
        if (f.type === 'IMAGE' && f.imageHash && f.visible !== false) { found = f.imageHash; return; }
    if ('children' in x) (x as ChildrenMixin).children.forEach(w);
  })(n);
  return found;
}

export type Ask = (png: Uint8Array, format: Format) => Promise<Sample[]>;

export type Measured = {
  image: string; format: string;
  crop: { x: number; y: number; w: number; h: number };
  verdicts: Record<string, Verdict[]>;   // keyed by ink colour
  regions: Record<string, { x: number; y: number; w: number; h: number; cells: number }[]>;
};

/** Measure every image at every format and draw the result. */
export async function measurePool(
  page: PageNode, inks: string[], ask: Ask, onProgress: (m: string) => void,
): Promise<{ measured: Measured[]; notes: string[] }> {
  const notes: string[] = [];
  const measured: Measured[] = [];
  const ROW = 220, SCALE = 260;   // thumbnail geometry

  let y = 0;
  for (const img of POOL) {
    onProgress(`${img.id}…`);
    let hash: string | null = null, size: { width: number; height: number } | null = null;
    try {
      const comp = await figma.importComponentByKeyAsync(img.key);
      hash = hashOf(comp);
      if (hash) size = await figma.getImageByHash(hash)!.getSizeAsync();
    } catch (e) { notes.push(`${img.id}: ${e instanceof Error ? e.message : String(e)}`); }
    if (!hash || !size) { notes.push(`${img.id}: no image reachable; skipped.`); continue; }

    let x = 0;
    for (const f of FORMATS) {
      const crop = cropFor(size.width, size.height, f, img.focus);
      // The crop as an ImagePaint transform, which is how it will actually be
      // drawn — measuring anything else would measure a picture nobody sees.
      const transform: Transform = [[crop.w, 0, crop.x], [0, crop.h, crop.y]];

      const thumbH = Math.round(SCALE * f.h / f.w);
      const tile = figma.createFrame();
      page.appendChild(tile);
      tile.name = `${img.id} · ${f.label}`;
      tile.resize(SCALE, thumbH);
      tile.x = x; tile.y = y;
      tile.clipsContent = true;
      tile.fills = [{ type: 'IMAGE', scaleMode: 'CROP', imageHash: hash, imageTransform: transform }];

      // Export at the real aspect so the samples match what a build would show.
      let png: Uint8Array | null = null;
      try { png = await tile.exportAsync({ format: 'PNG', constraint: { type: 'WIDTH', value: 240 } }); }
      catch (e) { notes.push(`${img.id} ${f.id}: export failed — ${e instanceof Error ? e.message : String(e)}`); }

      if (png) {
        const samples = await ask(png, f);
        const entry: Measured = { image: img.id, format: f.id, crop,
          verdicts: {}, regions: {} };
        for (const ink of inks) {
          const v = judge(samples, ink);
          entry.verdicts[ink] = v;
          entry.regions[ink] = regions(v);
        }
        measured.push(entry);
        drawOverlay(tile, entry, inks[0]);
      }
      x += SCALE + 24;
    }
    y += Math.round(SCALE * 1920 / 1080) + ROW;
  }
  return { measured, notes };
}

/** Marks the cells that cannot carry type, and outlines the largest region that
 *  can. Drawn ON the thumbnail so the verdict is checkable against the picture
 *  rather than taken on trust. */
function drawOverlay(tile: FrameNode, m: Measured, ink: string) {
  const v = m.verdicts[ink] ?? [];
  for (const cell of v) {
    if (cell.verdict === 'clear') continue;
    const r = figma.createRectangle();
    tile.appendChild(r);
    r.name = `${cell.verdict} σ${cell.sigma.toFixed(2)} ${cell.contrast.toFixed(1)}:1`;
    r.resize(tile.width / GRID.cols, tile.height / GRID.rows);
    r.x = cell.col * tile.width / GRID.cols;
    r.y = cell.row * tile.height / GRID.rows;
    r.fills = [paint(cell.verdict === 'busy' ? '#C0392B' : cell.verdict === 'low' ? '#8E44AD' : '#E67E22', 0.42)];
    r.strokes = [];
  }
  const best = (m.regions[ink] ?? [])[0];
  if (best) {
    const o = figma.createRectangle();
    tile.appendChild(o);
    o.name = `largest clear region ${Math.round(best.w * 100)}x${Math.round(best.h * 100)}%`;
    o.resize(Math.max(1, best.w * tile.width), Math.max(1, best.h * tile.height));
    o.x = best.x * tile.width; o.y = best.y * tile.height;
    o.fills = [];
    o.strokes = [paint('#2ECC71')];
    o.strokeWeight = 3;
  }
}

export { THRESHOLD, cells, GRID };
