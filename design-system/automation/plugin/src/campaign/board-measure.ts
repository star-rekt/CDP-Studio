// Measures a published board. Pure, and deliberately host-agnostic: the same
// code runs over Figma plugin nodes and over normalised REST JSON, so a
// reference board in this file and one in another file are measured identically.

export type Box = { x: number; y: number; width: number; height: number };
export type MeasureNode = {
  type: string; name: string; characters?: string; fontSize?: number; rotation?: number;
  cornerRadius?: number; visible?: boolean; strokeWeight?: number; strokeAlign?: string;
  vectorPaths?: Array<{ windingRule: string; data: string }>;
  strokes?: Array<{ type: string; visible?: boolean; color?: { r: number; g: number; b: number } }>;
  absoluteBoundingBox?: Box | null; absoluteRenderBounds?: Box | null;
  fills?: Array<{ type: string; visible?: boolean; scaleMode?: string;
    imageTransform?: number[][]; color?: { r: number; g: number; b: number } }>;
  children?: MeasureNode[];
};

export type ReferenceBoards = { fileKey: string; name: string | null; boards: BoardMeasure[]; scanned: number };

/** The design variables a reference supplies. These CONSTRUCT a layout; the
 *  archetype name is a description of what came out, never an input that picks
 *  a branch. Every rectangle is a fraction of the frame, so it transfers. */
export type Rect = { x: number; y: number; w: number; h: number };
/** One structural element of a reference board, described generically.
 *
 *  Nothing here names a device. A cut-out mask with a coloured border, a plain
 *  photo tile, a colour field, a plate behind a code — all of them are a path
 *  or a rectangle, with a fill and possibly a stroke. `path` is the element's
 *  own outline copied verbatim, so an outline nobody anticipated reproduces
 *  exactly; the renderer replays it rather than choosing from known shapes.
 *
 *  Stroke weight is a fraction of the element's width so it scales with the
 *  frame instead of arriving as a fixed pixel value. */
export type ElementVar = Rect & {
  kind: "vector" | "rect" | "frame";
  path: Array<{ windingRule: string; data: string }> | null;
  fill: "image" | "solid" | "gradient" | "none";
  fillColor: string | null;
  strokeColor: string | null;
  strokeW: number | null;
  strokeAlign: string | null;
  radius: number | null;
  holdsText: boolean;      // the copy sits on this element
  coversFrame: boolean;
  z: number;               // paint order, so elements replay back to front
};
export type DesignVariables = {
  typeBlock: Rect | null;          // where the copy sits
  typeStack: Array<{ y: number; h: number; size: number; accent: boolean }>;  // the ladder within it
  photos: ElementVar[];            // image-bearing elements, in paint order
  elements: ElementVar[];          // every structural element, in paint order
  ground: Rect | null;             // a full-frame surface treatment, if any
  margin: number | null;
  radius: number | null;
  accentRoles: number;             // how many elements spend the accent
  offerLines: number;              // 1 means the offer is set as a single line
};

export type BoardMeasure = {
  n: string; s: [number, number]; cb: boolean; ov: 0 | 1; a: string;
  capH: number | null; bw: number | null; mg: number | null; cs: string | null;
  lk: Array<[string, number, number, 0 | 1]>; lv: string | null;
  gr: 0 | 1; pc: number; ic: number; rad: number | null;
  cr: number[][]; ac: string | null; aa: number; pl: number[][]; tc: number;
  vars: DesignVariables;
};

export const KNOWN_FORMATS: Array<[number, number]> = [
  [1440, 920], [375, 680], [1080, 1080], [1080, 1350], [1080, 1920], [1200, 826],
  [1414, 239], [1414, 164], [1440, 480], [364, 100], [632, 108], [375, 96], [1516, 172],
];
export const isKnownFormat = (w: number, h: number) =>
  // Hero artboards are drawn a little under size in practice: five of the twelve
  // campaigns use 1418x906 rather than 1440x920. A 4px tolerance rejected every
  // one of them, so the reader found no hero in those files at all.
  (w >= 1380 && w <= 1470 && h >= 870 && h <= 950) ||
  KNOWN_FORMATS.some(f => Math.abs(w - f[0]) <= 4 && Math.abs(h - f[1]) <= 4);

const ACCENTS = ["#f14222", "#79ac41", "#d79503"];
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const hex = (c: { r: number; g: number; b: number }) =>
  "#" + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
// Ink bounds, never the layout box: a text node's bounding box includes leading
// and reports a block 700-1000px off its actual position.
const ink = (n: MeasureNode) => n.absoluteRenderBounds ?? n.absoluteBoundingBox ?? null;
const fills = (n: MeasureNode) => (n.fills ?? []).filter(f => f.visible !== false);
const imageFill = (n: MeasureNode) => fills(n).find(f => f.type === "IMAGE");
const solidFill = (n: MeasureNode) => fills(n).find(f => f.type === "SOLID");
const rotated = (n: MeasureNode) => {
  const r = Math.abs(Math.round(n.rotation ?? 0));
  return r >= 80 && r <= 100;
};

function walk(n: MeasureNode, out: MeasureNode[] = []): MeasureNode[] {
  out.push(n);
  for (const c of n.children ?? []) walk(c, out);
  return out;
}
// Union on a grid. Summing rectangles double-counts overlaps, which is exactly
// what a collage is, so a naive sum misclassifies it.
function unionFraction(boxes: Box[], f: Box, grid = 32): number {
  if (!boxes.length) return 0;
  let hit = 0;
  for (let y = 0; y < grid; y++) {
    const cy = f.y + (y + 0.5) * f.height / grid;
    for (let x = 0; x < grid; x++) {
      const cx = f.x + (x + 0.5) * f.width / grid;
      if (boxes.some(b => cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height)) hit++;
    }
  }
  return hit / (grid * grid);
}
function unionBox(b: Box[]): Box | null {
  if (!b.length) return null;
  const x = Math.min(...b.map(q => q.x)), y = Math.min(...b.map(q => q.y));
  return { x, y, width: Math.max(...b.map(q => q.x + q.width)) - x, height: Math.max(...b.map(q => q.y + q.height)) - y };
}

export function measureBoard(frame: MeasureNode): BoardMeasure | null {
  const f = frame.absoluteBoundingBox;
  if (!f) return null;
  const nodes = walk(frame).slice(1);
  const texts = nodes.filter(n => n.type === "TEXT" && ink(n) && ink(n)!.height > 1);
  const images = nodes.filter(n => imageFill(n) && n.type !== "TEXT" && ink(n));
  const block = unionBox(texts.map(n => ink(n)!));

  // Rank display type by font size, not ink height: a wrapped paragraph stacks
  // taller than one big line and would otherwise read as the numeral. A rotated
  // part's cap is its WIDTH, since its ink extent is its length.
  const size = (n: MeasureNode) => (typeof n.fontSize === "number" ? n.fontSize : ink(n)!.height);
  const cap = (n: MeasureNode) => (rotated(n) ? ink(n)!.width : ink(n)!.height);
  const display = texts
    .filter(n => cap(n) <= size(n) * 1.6 && (n.characters ?? "").length <= 24)
    .sort((a, b) => size(b) - size(a));
  const numeral = display[0] ? cap(display[0]) : null;
  const lk = (numeral
    ? display.slice(0, 6).map(n => [
        (n.characters ?? n.name).slice(0, 13), r3(size(n) / size(display[0])),
        Math.round(n.rotation ?? 0), imageFill(n) ? 1 : 0,
      ] as [string, number, number, 0 | 1])
    : []);
  // Threshold on rotation, not on size. The gate used to require a ratio above
  // 0.4, which was carried over from ink ratios (EXTRA measures 0.97 as ink);
  // its fontSize ratio is 0.330, so that gate missed every rotated prefix.
  // Nothing else in the lockup is ever rotated, so the small floor only guards
  // against a rotated stray caption.
  const hasRotatedPrefix = lk.some(l => Math.abs(l[2]) >= 80 && Math.abs(l[2]) <= 100 && l[1] >= 0.15);

  let mg: number | null = null, ov: 0 | 1 = 0;
  if (block) {
    mg = r3(Math.min(block.x - f.x, block.y - f.y,
      f.x + f.width - block.x - block.width, f.y + f.height - block.y - block.height) / f.width);
    if (mg < -0.02) { ov = 1; mg = null; } else if (mg < 0) mg = 0;
  }
  const pc = r3(unionFraction(images.map(n => ink(n)!), f));
  const largest = images.slice().sort((a, b) =>
    ink(b)!.width * ink(b)!.height - ink(a)!.width * ink(a)!.height)[0];
  const accentNodes = nodes.filter(n => {
    const s = solidFill(n);
    return !!s && !!s.color && ACCENTS.includes(hex(s.color).toLowerCase());
  });
  const aa = r3(unionFraction(accentNodes.filter(n => ink(n)).map(n => ink(n)!), f));
  const cx = block ? (block.x + block.width / 2 - f.x) / f.width : null;
  const cr = images.map(n => {
    const fi = imageFill(n)!;
    if (fi.scaleMode !== "CROP" || !fi.imageTransform) return null;
    const m = fi.imageTransform;
    return [r3(m[0][0]), r3(m[1][1]), r3(m[0][2] + m[0][0] / 2), r3(m[1][2] + m[1][1] / 2)];
  }).filter((x): x is number[] => !!x).slice(0, 4);

  // A plate is a small image-filled rect behind a short line. Without the size
  // bound, a full-bleed background matched and reported an 18x plate.
  const pl: number[][] = [];
  for (const t of display.slice(1)) {
    const ti = ink(t)!;
    const p = images.find(n => {
      const b = ink(n)!;
      return b.x <= ti.x && b.y <= ti.y && b.x + b.width >= ti.x + ti.width && b.y + b.height >= ti.y + ti.height;
    });
    const pb = p ? ink(p)! : null;
    if (pb && pb.width / ti.width <= 3.5 && pb.height / ti.height <= 5 &&
        (pb.width * pb.height) / (f.width * f.height) < 0.4) {
      pl.push([r3(pb.width / ti.width), r3(pb.height / ti.height),
        typeof p!.cornerRadius === "number" ? r3(p!.cornerRadius) : 0]);
    }
  }
  const rel = (b: Box): Rect => ({ x: r3((b.x - f.x) / f.width), y: r3((b.y - f.y) / f.height),
    w: r3(b.width / f.width), h: r3(b.height / f.height) });
  const covers = (b: Box) => b.width >= f.width * 0.97 && b.height >= f.height * 0.97;
  // A full-frame image is the ground -- paper texture, a photographic field --
  // not a tile. Counting it as a tile turned every board into a full bleed.
  const groundNode = images.find(n => covers(ink(n)!));
  const tiles = images.filter(n => n !== groundNode);
  const accentIds = new Set(accentNodes.map(n => n.name + ':' + Math.round(ink(n)?.y ?? 0)));
  // Every element that paints something, in the order it paints. A structural
  // element is one with a fill or a stroke -- groups and empty frames carry no
  // appearance and are skipped.
  const textBoxes = texts.map(t => ink(t)!);
  const elements: ElementVar[] = nodes
    .filter(n => n.type !== "TEXT" && ink(n) &&
      (fills(n).length > 0 || (n.strokes ?? []).filter(x => x.visible !== false).length > 0))
    .map((n, i) => {
      const b = ink(n)!;
      const all = fills(n);
      const f0 = all.find(x => x.type === "IMAGE") ?? all[0];
      const strokes = (n.strokes ?? []).filter(x => x.visible !== false);
      const s0 = strokes.find(x => x.type === "SOLID");
      return Object.assign(rel(b), {
        kind: (n.type === "VECTOR" || n.type === "BOOLEAN_OPERATION" ? "vector"
          : n.type === "FRAME" ? "frame" : "rect") as ElementVar["kind"],
        // Copied verbatim: an outline nobody anticipated still reproduces.
        path: Array.isArray(n.vectorPaths) && n.vectorPaths.length
          ? n.vectorPaths.map(p => ({ windingRule: p.windingRule, data: p.data })) : null,
        fill: (!f0 ? "none" : f0.type === "IMAGE" ? "image"
          : f0.type === "SOLID" ? "solid" : "gradient") as ElementVar["fill"],
        fillColor: f0 && f0.type === "SOLID" && f0.color ? hex(f0.color) : null,
        strokeColor: s0 && s0.color ? hex(s0.color) : null,
        strokeW: strokes.length && typeof n.strokeWeight === "number" && b.width > 0
          ? r3(n.strokeWeight / b.width) : null,
        strokeAlign: strokes.length ? (n.strokeAlign ?? null) : null,
        radius: typeof n.cornerRadius === "number" ? r3(n.cornerRadius) : null,
        // A copy field is whatever the type actually sits on top of.
        holdsText: textBoxes.some(t => t.x >= b.x - 2 && t.y >= b.y - 2 &&
          t.x + t.width <= b.x + b.width + 2 && t.y + t.height <= b.y + b.height + 2),
        coversFrame: b.width >= f.width * 0.97 && b.height >= f.height * 0.97,
        z: i,
      });
    });
  const vars: DesignVariables = {
    typeBlock: block ? rel(block) : null,
    typeStack: display.slice(0, 8).map(n => ({
      y: r3((ink(n)!.y - f.y) / f.height), h: r3(cap(n) / f.height),
      size: r3(size(n) / (numeral || 1)),
      accent: accentIds.has(n.name + ':' + Math.round(ink(n)!.y)),
    })).sort((a, b) => a.y - b.y),
    photos: elements.filter(e => e.fill === "image" && !e.coversFrame),
    elements,
    ground: groundNode ? rel(ink(groundNode)!) : null,
    margin: mg,
    radius: tiles.length && typeof tiles[0].cornerRadius === "number" ? r3(tiles[0].cornerRadius) : null,
    accentRoles: accentNodes.length,
    // A single text node carrying the whole offer is a different typographic
    // system from a stacked numeral, and the two are not interchangeable.
    offerLines: display.filter(n => size(n) >= (display[0] ? size(display[0]) : 1) * 0.9).length,
  };
  const known = isKnownFormat(Math.round(f.width), Math.round(f.height));
  return {
    vars,
    n: frame.name.slice(0, 40), s: [Math.round(f.width), Math.round(f.height)],
    cb: known && numeral !== null && numeral / f.height >= 0.06, ov,
    a: aa > 0.5 ? "saturated-field" : images.length >= 4 ? "collage"
      : pc < 0.08 ? "flat-field-grain-type"
      : pc > 0.85 && images.length <= 2 ? "full-bleed-subject-opposite" : "band",
    capH: numeral !== null ? r3(numeral / f.height) : null,
    bw: block ? r3(block.width / f.width) : null, mg,
    cs: cx === null ? null : cx < 0.45 ? "L" : cx > 0.55 ? "R" : "C",
    lk, lv: lk.length ? (hasRotatedPrefix ? "A-rotated-prefix" : "B-stacked-prefix") : null,
    gr: texts.some(n => imageFill(n)) ? 1 : 0, pc, ic: images.length,
    rad: largest && typeof largest.cornerRadius === "number" ? r3(largest.cornerRadius) : null,
    cr, ac: accentNodes.length ? hex(solidFill(accentNodes[0])!.color!) : null, aa, pl, tc: texts.length,
  };
}

// Outermost frames at a known output size; do not descend into a match.
export function findBoards(root: MeasureNode, limit = 40): MeasureNode[] {
  const out: MeasureNode[] = [];
  (function scan(n: MeasureNode) {
    if (out.length >= limit) return;
    const b = n.absoluteBoundingBox;
    if (b && n !== root && isKnownFormat(Math.round(b.width), Math.round(b.height))) { out.push(n); return; }
    for (const c of n.children ?? []) scan(c);
  })(root);
  return out;
}

// Near-duplicates skew an envelope: one file held six identical heroes.
export function dedupe(boards: BoardMeasure[]): BoardMeasure[] {
  const seen = new Set<string>(), out: BoardMeasure[] = [];
  for (const b of boards) {
    const k = [b.s.join("x"), b.capH, b.bw, b.a, b.lk.map(l => l[1]).join(",")].join("|");
    if (!seen.has(k)) { seen.add(k); out.push(b); }
  }
  return out;
}

// Reference boards already in the open file: no network, no token. Lives here
// rather than in the integrations module because the main thread imports it,
// and the main bundle has no DOM.
export function measureLocalBoards(page: MeasureNode): ReferenceBoards {
  const frames = findBoards(page);
  const boards = frames.map(measureBoard).filter((m): m is BoardMeasure => !!m && m.cb);
  return { fileKey: "local", name: page.name, boards: dedupe(boards), scanned: frames.length };
}
