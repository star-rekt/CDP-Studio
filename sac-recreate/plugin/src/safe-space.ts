/** Where a photograph can carry type — measured, per format.
 *
 *  Cropping backwards: the asset decides the crop, and the crop decides where
 *  copy can go. The same photograph cut 1440x920 for a hero and 1080x1920 for a
 *  story shows different parts of itself, so a region that is quiet in one is
 *  often the subject in the other. Measuring the whole image once and calling
 *  the result "copy-safe areas" would be measuring something nobody ever sees.
 *
 *  Nothing here looks at an image. This file computes which window a format
 *  takes, divides it into cells, and decides which cells can carry type from
 *  samples handed to it. The sampling is in the UI, because only that thread
 *  has a canvas to decode a PNG with.
 */

export type Format = { id: string; label: string; w: number; h: number };

/** The deliverables these boards actually carry, so a measurement exists for
 *  every placement a brief can ask for and for nothing it cannot. */
export const FORMATS: Format[] = [
  { id: 'hero-desktop', label: 'HP Hero', w: 1440, h: 920 },
  { id: 'social-1x1', label: 'Paid social 1:1', w: 1080, h: 1080 },
  { id: 'social-4x5', label: 'Paid social 4:5', w: 1080, h: 1350 },
  { id: 'social-9x16', label: 'Paid social 9:16', w: 1080, h: 1920 },
  { id: 'cplp-tile', label: 'CPLP tile', w: 1440, h: 480 },
  { id: 'email-hero', label: 'Email hero', w: 1200, h: 800 },
];

/** What counts as quiet enough, and legible enough, to carry type.
 *
 *  INHERITED AND UNVERIFIED. These three numbers came out of an earlier pass on
 *  this project and no measurement here has confirmed them. They are the one
 *  thing in this file that decides an outcome rather than reporting one, so
 *  they are declared where they can be seen and changed, and every cell's raw
 *  sigma and contrast is reported alongside the verdict — a threshold you
 *  cannot see is a judgement you cannot check.
 */
export const THRESHOLD = {
  /** Luminance standard deviation above which a region is too busy for type,
   *  however light or dark it is. A detailed background defeats contrast. */
  sigma: 0.18,
  /** WCAG contrast below which type is not readable at all. */
  minContrast: 2.5,
  /** Below this it is readable but wants a designer's eye. */
  reviewContrast: 3.5,
};

/** The window a format takes out of an image.
 *
 *  Aspect-correct, centred on the image's focal point, and clamped so the
 *  window stays inside the picture — a large crop therefore pans rather than
 *  sampling past the edge. Returned as fractions of the source image, which is
 *  what an ImagePaint's transform wants. */
export function cropFor(imgW: number, imgH: number, f: Format,
                        focus = { x: 0.5, y: 0.5 }): { x: number; y: number; w: number; h: number } {
  const want = f.w / f.h, have = imgW / imgH;
  // A target WIDER than the source takes the full width and loses height; a
  // narrower one takes the full height and loses width. Written the other way
  // round first, which produced a window 2.67 times the width of the image for
  // a 9:16 story -- every format came out invalid, and the only reason that is
  // not in the build is that the numbers were checked against the real image
  // and format sizes before it shipped.
  const w = want > have ? 1 : want / have;
  const h = want > have ? have / want : 1;
  const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));
  return { x: clamp(focus.x - w / 2, 1 - w), y: clamp(focus.y - h / 2, 1 - h), w, h };
}

export type Cell = { col: number; row: number; x: number; y: number; w: number; h: number };
/** Cells as fractions of the CROPPED frame, which is the thing copy is placed
 *  on. 8 x 8 is fine enough to find a quiet quarter and coarse enough that one
 *  bright twig does not disqualify a region. */
export const GRID = { cols: 8, rows: 8 };
export function cells(grid = GRID): Cell[] {
  const out: Cell[] = [];
  for (let row = 0; row < grid.rows; row++) for (let col = 0; col < grid.cols; col++)
    out.push({ col, row, x: col / grid.cols, y: row / grid.rows,
      w: 1 / grid.cols, h: 1 / grid.rows });
  return out;
}

/** What the UI measures for one cell. */
export type Sample = { col: number; row: number; luminance: number; sigma: number };

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

export type Verdict = {
  col: number; row: number; luminance: number; sigma: number;
  contrast: number;
  /** `clear` carries type as it is. `review` is legible but close. `busy` is
   *  too varied whatever the contrast. `low` is even but too near the ink. */
  verdict: 'clear' | 'review' | 'busy' | 'low';
};

/** Judge every cell against one ink colour. */
export function judge(samples: Sample[], ink: string, t = THRESHOLD): Verdict[] {
  const inkLum = lum(ink);
  return samples.map(s => {
    const contrast = ratio(inkLum, s.luminance);
    const verdict: Verdict['verdict'] =
      s.sigma > t.sigma ? 'busy'
      : contrast < t.minContrast ? 'low'
      : contrast < t.reviewContrast ? 'review' : 'clear';
    return { col: s.col, row: s.row, luminance: s.luminance, sigma: s.sigma, contrast, verdict };
  });
}

export type Region = { x: number; y: number; w: number; h: number; cells: number };

/** The largest axis-aligned rectangles of `clear` cells.
 *
 *  Rectangles rather than a blob, because a copy block is a rectangle: a
 *  comfortable L-shaped region is of no use to a lockup. Found by taking every
 *  maximal rectangle and keeping the ones nothing else contains. */
export function regions(verdicts: Verdict[], grid = GRID, allow: Verdict['verdict'][] = ['clear']): Region[] {
  const ok = new Set(verdicts.filter(v => allow.includes(v.verdict)).map(v => `${v.col},${v.row}`));
  const found: Region[] = [];
  for (let r0 = 0; r0 < grid.rows; r0++) for (let c0 = 0; c0 < grid.cols; c0++) {
    if (!ok.has(`${c0},${r0}`)) continue;
    for (let r1 = r0; r1 < grid.rows; r1++) for (let c1 = c0; c1 < grid.cols; c1++) {
      let full = true;
      for (let r = r0; r <= r1 && full; r++) for (let c = c0; c <= c1; c++)
        if (!ok.has(`${c},${r}`)) { full = false; break; }
      if (!full) continue;
      found.push({ x: c0 / grid.cols, y: r0 / grid.rows,
        w: (c1 - c0 + 1) / grid.cols, h: (r1 - r0 + 1) / grid.rows,
        cells: (c1 - c0 + 1) * (r1 - r0 + 1) });
    }
  }
  // Drop any rectangle wholly inside another.
  const inside = (a: Region, b: Region) =>
    a.x >= b.x - 1e-9 && a.y >= b.y - 1e-9 &&
    a.x + a.w <= b.x + b.w + 1e-9 && a.y + a.h <= b.y + b.h + 1e-9;
  return found
    .filter((a, i) => !found.some((b, j) => i !== j && inside(a, b) && b.cells > a.cells))
    .sort((a, b) => b.cells - a.cells)
    .slice(0, 6);
}

/** Does a copy block land somewhere this photograph can carry it?
 *
 *  The question a registered layout actually asks: it states where the copy
 *  goes, and this says whether THIS image, cut to THIS format, can take it. */
export function covers(block: { x: number; y: number; w: number; h: number }, verdicts: Verdict[],
                       grid = GRID): { worst: Verdict['verdict']; busy: number; low: number; total: number } {
  const c0 = Math.floor(block.x * grid.cols), c1 = Math.ceil((block.x + block.w) * grid.cols) - 1;
  const r0 = Math.floor(block.y * grid.rows), r1 = Math.ceil((block.y + block.h) * grid.rows) - 1;
  const hit = verdicts.filter(v => v.col >= c0 && v.col <= c1 && v.row >= r0 && v.row <= r1);
  const busy = hit.filter(v => v.verdict === 'busy').length;
  const low = hit.filter(v => v.verdict === 'low').length;
  const worst: Verdict['verdict'] = busy ? 'busy' : low ? 'low'
    : hit.some(v => v.verdict === 'review') ? 'review' : 'clear';
  return { worst, busy, low, total: hit.length };
}
