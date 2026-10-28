/** Where a photograph's subject is, and which third of it copy can sit on --
 *  worked out on-device, with no model calls and no tokens.
 *
 *  Two MediaPipe detectors (bundled WASM + public/models/*.tflite, so it works
 *  offline and inside the desktop app's CSP): EfficientDet-Lite0 for people
 *  and the COCO gear classes our pursuits actually show (skis, snowboard,
 *  surfboard, bicycle, kite, boat, backpack), and BlazeFace for faces, which
 *  become `keep` boxes -- never cropped, never covered. A photo with nothing
 *  detectable (a landscape, a swimmer far out on the water) falls back to a
 *  cheap saliency map: edge energy plus colour distance from the image mean,
 *  on a 128px downscale.
 *
 *  Every box is normalised 0-1 on the SOURCE image, [x, y, w, h] -- the same
 *  convention as zones.json's `rect` -- so framing (autoFrame.ts) can map it
 *  through any crop. Each photo is analysed once: results are cached by a
 *  hash of its src on the server (GET/PUT /api/photo-analysis), so no asset,
 *  placement or restart ever pays for the same photo twice. */
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import type { ObjectDetector, FaceDetector } from '@mediapipe/tasks-vision';

export type Box = [number, number, number, number];
export type PhotoAnalysis = {
  v: number;
  subject: Box;
  keep: Box[];
  side: 'left' | 'right' | 'centre';
  dark: boolean;
  via: 'detector' | 'saliency';
};

// Bump when the analysis itself changes, so cached results from an older
// version are recomputed rather than trusted.
const VERSION = 1;
const SUBJECTS = new Set(['person', 'skis', 'snowboard', 'surfboard', 'bicycle', 'kite',
  'boat', 'backpack', 'dog', 'horse', 'skateboard', 'sports ball']);
// Detections smaller than this share of the frame are noise, not a subject.
const MIN_AREA = 0.002;
const MAP_W = 128;

let detectors: Promise<{ objects: ObjectDetector; faces: FaceDetector } | null> | null = null;
const loadDetectors = () => detectors ??= (async () => {
  const { ObjectDetector, FaceDetector } = await import('@mediapipe/tasks-vision');
  const fileset = { wasmLoaderPath, wasmBinaryPath };
  const [objects, faces] = await Promise.all([
    ObjectDetector.createFromOptions(fileset, { runningMode: 'IMAGE', scoreThreshold: 0.35, maxResults: 10,
      baseOptions: { modelAssetPath: '/models/efficientdet_lite0.tflite', delegate: 'CPU' } }),
    FaceDetector.createFromOptions(fileset, { runningMode: 'IMAGE', minDetectionConfidence: 0.5,
      baseOptions: { modelAssetPath: '/models/blaze_face_short_range.tflite', delegate: 'CPU' } }),
  ]);
  return { objects, faces };
})().catch(() => null); // no detectors -> saliency only, never a failed analysis

const union = (boxes: Box[]): Box => {
  const x0 = Math.min(...boxes.map(b => b[0])), y0 = Math.min(...boxes.map(b => b[1]));
  const x1 = Math.max(...boxes.map(b => b[0] + b[2])), y1 = Math.max(...boxes.map(b => b[1] + b[3]));
  return [x0, y0, x1 - x0, y1 - y0];
};
const pad = ([x, y, w, h]: Box, by: number): Box => {
  const x0 = Math.max(0, x - w * by), y0 = Math.max(0, y - h * by);
  return [x0, y0, Math.min(1, x + w * (1 + by)) - x0, Math.min(1, y + h * (1 + by)) - y0];
};

/** Luma and a 0-1 saliency energy per cell of a MAP_W-wide downscale. */
function energyMap(img: HTMLImageElement) {
  const w = MAP_W, h = Math.max(1, Math.round(MAP_W * img.naturalHeight / img.naturalWidth));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const px = ctx.getImageData(0, 0, w, h).data;
  const luma = new Float32Array(w * h);
  let mr = 0, mg = 0, mb = 0;
  for (let i = 0; i < w * h; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    luma[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    mr += r; mg += g; mb += b;
  }
  mr /= w * h; mg /= w * h; mb /= w * h;
  const edge = new Float32Array(w * h), colour = new Float32Array(w * h);
  let maxEdge = 1e-6, maxColour = 1e-6;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const at = (dx: number, dy: number) => luma[(y + dy) * w + x + dx];
      const gx = at(1, -1) + 2 * at(1, 0) + at(1, 1) - at(-1, -1) - 2 * at(-1, 0) - at(-1, 1);
      const gy = at(-1, 1) + 2 * at(0, 1) + at(1, 1) - at(-1, -1) - 2 * at(0, -1) - at(1, -1);
      const i = y * w + x;
      edge[i] = Math.hypot(gx, gy);
      colour[i] = Math.hypot(px[i * 4] - mr, px[i * 4 + 1] - mg, px[i * 4 + 2] - mb);
      maxEdge = Math.max(maxEdge, edge[i]); maxColour = Math.max(maxColour, colour[i]);
    }
  const energy = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) energy[i] = 0.5 * edge[i] / maxEdge + 0.5 * colour[i] / maxColour;
  return { w, h, luma, energy };
}

/** The box holding the middle 70% of the energy along each axis. */
function energyBox({ w, h, energy }: ReturnType<typeof energyMap>): Box {
  const cols = new Float32Array(w), rows = new Float32Array(h);
  let total = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) { const e = energy[y * w + x]; cols[x] += e; rows[y] += e; total += e; }
  const span = (sums: Float32Array) => {
    let acc = 0, lo = 0, hi = sums.length - 1;
    for (let i = 0; i < sums.length; i++) { acc += sums[i]; if (acc < total * 0.15) lo = i + 1; }
    acc = 0;
    for (let i = sums.length - 1; i >= 0; i--) { acc += sums[i]; if (acc < total * 0.15) hi = i - 1; }
    return [lo / sums.length, Math.max(1, hi - lo + 1) / sums.length];
  };
  const [x, bw] = span(cols), [y, bh] = span(rows);
  return [x, y, bw, bh];
}

/** The third with the least subject and least busy texture is where copy goes;
 *  `dark` is whether that third is dark enough for white type. */
function sideFor(map: ReturnType<typeof energyMap>, subject: Box): Pick<PhotoAnalysis, 'side' | 'dark'> {
  const sides = ['left', 'centre', 'right'] as const;
  const { w, h, luma, energy } = map;
  let total = 1e-6;
  const busy = [0, 0, 0], light = [0, 0, 0], cells = [0, 0, 0];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = Math.min(2, Math.floor(3 * x / w)), i = y * w + x;
      busy[t] += energy[i]; light[t] += luma[i]; cells[t]++; total += energy[i];
    }
  const [sx, , sw] = subject;
  const covered = (t: number) => Math.max(0, Math.min(sx + sw, (t + 1) / 3) - Math.max(sx, t / 3)) / Math.max(sw, 1e-6);
  const score = sides.map((_, t) => busy[t] / total + 2 * covered(t));
  const best = score.indexOf(Math.min(...score));
  return { side: sides[best], dark: light[best] / Math.max(1, cells[best]) < 0.5 };
}

export async function analysePhoto(img: HTMLImageElement): Promise<PhotoAnalysis> {
  const map = energyMap(img);
  const nw = img.naturalWidth, nh = img.naturalHeight;
  const toBox = (b: { originX: number; originY: number; width: number; height: number }): Box =>
    [b.originX / nw, b.originY / nh, b.width / nw, b.height / nh];
  const found = await loadDetectors();
  const subjects: Box[] = [], keep: Box[] = [];
  if (found) {
    for (const d of found.objects.detect(img).detections) {
      const name = d.categories[0]?.categoryName;
      if (d.boundingBox && name && SUBJECTS.has(name)) subjects.push(toBox(d.boundingBox));
    }
    for (const d of found.faces.detect(img).detections)
      if (d.boundingBox) keep.push(pad(toBox(d.boundingBox), 0.15));
  }
  const real = [...subjects, ...keep].filter(b => b[2] * b[3] >= MIN_AREA);
  const subject = real.length ? union(real) : energyBox(map);
  return { v: VERSION, subject, keep, ...sideFor(map, subject), via: real.length ? 'detector' : 'saliency' };
}

let table: Promise<Record<string, PhotoAnalysis>> | null = null;
const cached = () => table ??= fetch('/api/photo-analysis')
  .then(r => r.ok ? r.json() : { items: {} }).then(j => j.items ?? {}).catch(() => ({}));
const hashOf = async (src: string) => [...new Uint8Array(
  await crypto.subtle.digest('SHA-256', new TextEncoder().encode(src)))]
  .map(b => b.toString(16).padStart(2, '0')).join('');
const memo = new Map<string, Promise<PhotoAnalysis | null>>();

/** The analysis for a photo src, from memory, then the server's cache, and
 *  only then by actually running it (and keeping the result). `null` when the
 *  image cannot be loaded -- callers leave the photo exactly as it was. */
export function analysisFor(src: string): Promise<PhotoAnalysis | null> {
  let pending = memo.get(src);
  if (!pending) {
    pending = (async () => {
      const [hash, known] = await Promise.all([hashOf(src), cached()]);
      if (known[hash]?.v === VERSION) return known[hash];
      const img = new Image();
      img.src = src;
      await img.decode();
      const analysis = await analysePhoto(img);
      known[hash] = analysis;
      void fetch(`/api/photo-analysis/${hash}`, { method: 'PUT',
        headers: { 'content-type': 'application/json' }, body: JSON.stringify(analysis) }).catch(() => {});
      return analysis;
    })().catch(() => null);
    memo.set(src, pending);
  }
  return pending;
}
