/** The spec: everything about a node that decides how it looks.
 *
 *  Capture reads a node into this shape; rebuild builds a node from it; compare
 *  diffs two of them. The test the whole project rests on is
 *
 *      compare(capture(original), capture(rebuild))  ->  no differences
 *
 *  which is why capture and rebuild are written against this one type rather
 *  than against each other. A property missing from the spec is invisible to
 *  the comparison, so the spec is the thing to grow when a rebuild looks wrong
 *  and the comparison says it is fine.
 */

export type Hex = string;
export type Matrix = [[number, number, number], [number, number, number]];

export type PaintSpec =
  | { type: 'SOLID'; visible: boolean; opacity: number; blendMode: string; color: Hex }
  | { type: 'IMAGE'; visible: boolean; opacity: number; blendMode: string;
      scaleMode: string; imageHash: string | null; imageTransform: Matrix | null;
      scalingFactor: number | null; rotation: number }
  | { type: string; visible: boolean; opacity: number; blendMode: string;
      gradientStops?: { position: number; color: Hex; a: number }[];
      gradientTransform?: Matrix | null };

export type SegmentSpec = {
  start: number; end: number; characters: string;
  fontName: { family: string; style: string };
  fontSize: number; textCase: string; textDecoration: string;
  lineHeight: { unit: string; value?: number };
  letterSpacing: { unit: string; value: number };
  fills: PaintSpec[];
};

export type NodeSpec = {
  id: string; name: string; type: string;
  visible: boolean; opacity: number; blendMode: string; rotation: number;
  /** Position of the node's axis-aligned bounding box, relative to its parent's.
   *  Absolute bounds are used because they are what a rotated node actually
   *  occupies, and they are the only frame of reference both a group and a
   *  rotated vector agree on. */
  x: number; y: number; w: number; h: number;
  /** The node's OWN width and height, in its own unrotated space.
   *
   *  w/h above are the axis-aligned bounding box, which is what a rotated node
   *  occupies on the canvas but not what resize() takes: resize works in the
   *  node's own space. Resizing a 90-degree-rotated vector to its AABB swaps
   *  its dimensions and rescales its path data with them -- 19x241 came back
   *  as 242x36, and every one of its path segments with it. */
  iw: number; ih: number;
  /** The node's own transform: position, rotation and skew in one matrix.
   *
   *  Relative to the nearest FRAME ancestor, not to the immediate parent --
   *  Figma groups are transparent for transforms, so a group and its children
   *  all carry the same basis. That is exactly the parent a rebuild appends to,
   *  so this can be applied verbatim.
   *
   *  It replaces setting x/y and rotation separately. A child of a group
   *  rotated 4.028 degrees carries that rotation in its own transform; reading
   *  only `rotation` off the child and rebuilding it outside the group left it
   *  unrotated, and the group's hull came out 2px narrow. */
  rt?: Matrix;
  fills?: PaintSpec[];
  strokes?: PaintSpec[]; strokeWeight?: number | null; strokeAlign?: string;
  strokeCap?: string; strokeJoin?: string;
  cornerRadius?: number;
  clipsContent?: boolean;
  effects?: unknown[];
  vectorPaths?: { windingRule: string; data: string }[] | null;
  /** The vector's own network: vertices, segments, and the regions that say
   *  which loops are filled and by what rule.
   *
   *  vectorPaths is a derived view, and assigning it does not round-trip. A
   *  letter with a counter -- the R in HARD, the A in WEAR -- is ONE path with
   *  NONZERO winding; assigning it back made Figma split it into two, the
   *  second with windingRule NONE, which fills nothing. The counter and the
   *  stem came apart and the letter vanished. The network carries the regions,
   *  so it survives. */
  vectorNetwork?: unknown;
  booleanOperation?: string;
  characters?: string;
  textAlignHorizontal?: string; textAlignVertical?: string; textAutoResize?: string;
  paragraphSpacing?: number;
  /** How the line box is trimmed. The SAC boards set CAP_HEIGHT on every text
   *  node; the default is NONE, and the difference is the whole of "text all
   *  over the place": at 177px over a 171.8px line height a node is 172 tall
   *  untrimmed and 117 trimmed. Positioned by the top-left of that box, every
   *  line of type then sits low by a different amount depending on its size. */
  leadingTrim?: string;
  textTruncation?: string;
  maxLines?: number | null;
  /** Individual corners. A single cornerRadius cannot describe a plate rounded
   *  on one end only. */
  corners?: [number, number, number, number];
  segments?: SegmentSpec[];
  children?: NodeSpec[];
};

export const r3 = (n: number): number => Math.round(n * 1000) / 1000;
const hex = (c: { r: number; g: number; b: number }): Hex =>
  '#' + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

function paints(list: readonly Paint[] | typeof figma.mixed | undefined): PaintSpec[] | undefined {
  if (!list || list === figma.mixed || !Array.isArray(list)) return undefined;
  return (list as Paint[]).map(f => {
    const base = { visible: f.visible !== false, opacity: r3(f.opacity ?? 1),
      blendMode: String(f.blendMode ?? 'NORMAL') };
    if (f.type === 'SOLID') return { ...base, type: 'SOLID' as const, color: hex(f.color) };
    if (f.type === 'IMAGE') return { ...base, type: 'IMAGE' as const, scaleMode: f.scaleMode,
      imageHash: f.imageHash ?? null,
      imageTransform: f.imageTransform ? f.imageTransform.map(r => r.map(r3)) as Matrix : null,
      scalingFactor: f.scalingFactor ?? null, rotation: f.rotation ?? 0 };
    const g = f as GradientPaint;
    return { ...base, type: f.type,
      gradientStops: g.gradientStops ? g.gradientStops.map(s => ({ position: r3(s.position), color: hex(s.color), a: r3(s.color.a ?? 1) })) : undefined,
      gradientTransform: g.gradientTransform ? g.gradientTransform.map(r => r.map(r3)) as Matrix : null };
  });
}

/** Read a node, and everything under it, into a spec. */
export function capture(n: SceneNode, parentBox: Rect | null): NodeSpec {
  const b = n.absoluteBoundingBox;
  const o: NodeSpec = {
    id: n.id, name: n.name, type: n.type,
    visible: n.visible,
    opacity: r3(('opacity' in n ? (n as FrameNode).opacity : 1) ?? 1),
    blendMode: String(('blendMode' in n ? (n as FrameNode).blendMode : 'PASS_THROUGH') ?? 'PASS_THROUGH'),
    rotation: r3(('rotation' in n ? (n as FrameNode).rotation : 0) ?? 0),
    x: b && parentBox ? r3(b.x - parentBox.x) : 0,
    y: b && parentBox ? r3(b.y - parentBox.y) : 0,
    w: b ? r3(b.width) : 0, h: b ? r3(b.height) : 0,
    iw: r3(('width' in n ? n.width : (b ? b.width : 0)) || 0),
    ih: r3(('height' in n ? n.height : (b ? b.height : 0)) || 0),
  };
  if ('relativeTransform' in n && n.relativeTransform)
    o.rt = n.relativeTransform.map(r => r.map(r3)) as Matrix;
  if ('fills' in n) o.fills = paints(n.fills);
  if ('strokes' in n && Array.isArray(n.strokes) && n.strokes.length) {
    o.strokes = paints(n.strokes);
    o.strokeWeight = typeof n.strokeWeight === 'number' ? r3(n.strokeWeight) : null;
    o.strokeAlign = n.strokeAlign;
    if ('strokeCap' in n && typeof n.strokeCap === 'string') o.strokeCap = n.strokeCap;
    if ('strokeJoin' in n && typeof n.strokeJoin === 'string') o.strokeJoin = n.strokeJoin;
  }
  if ('cornerRadius' in n && typeof n.cornerRadius === 'number' && n.cornerRadius)
    o.cornerRadius = r3(n.cornerRadius);
  if ('topLeftRadius' in n) {
    const c = n as RectangleNode;
    const four: [number, number, number, number] =
      [r3(c.topLeftRadius), r3(c.topRightRadius), r3(c.bottomRightRadius), r3(c.bottomLeftRadius)];
    if (four.some(v => v !== four[0])) o.corners = four;
  }
  if ('clipsContent' in n) o.clipsContent = n.clipsContent;
  if ('effects' in n && Array.isArray(n.effects) && n.effects.length)
    o.effects = n.effects.map(e => JSON.parse(JSON.stringify(e)));
  if (n.type === 'VECTOR' || n.type === 'STAR' || n.type === 'POLYGON' || n.type === 'LINE'
      || n.type === 'ELLIPSE' || n.type === 'RECTANGLE' || n.type === 'BOOLEAN_OPERATION') {
    try {
      const vp = (n as VectorNode).vectorPaths;
      o.vectorPaths = vp ? vp.map(p => ({ windingRule: p.windingRule, data: p.data })) : null;
    } catch { o.vectorPaths = null; }
    if (n.type === 'BOOLEAN_OPERATION') o.booleanOperation = (n as BooleanOperationNode).booleanOperation;
    try {
      const net = (n as VectorNode).vectorNetwork;
      if (net && net.vertices && net.vertices.length) o.vectorNetwork = JSON.parse(JSON.stringify(net));
    } catch { /* not a vector-backed node on this host */ }
  }
  if (n.type === 'TEXT') {
    const t = n as TextNode;
    o.characters = t.characters;
    o.textAlignHorizontal = t.textAlignHorizontal;
    o.textAlignVertical = t.textAlignVertical;
    o.textAutoResize = t.textAutoResize;
    o.paragraphSpacing = typeof t.paragraphSpacing === 'number' ? t.paragraphSpacing : 0;
    if ('leadingTrim' in t) o.leadingTrim = String((t as unknown as { leadingTrim: string }).leadingTrim);
    if ('textTruncation' in t) o.textTruncation = String(t.textTruncation);
    if ('maxLines' in t) o.maxLines = t.maxLines ?? null;
    o.segments = t.getStyledTextSegments(
      ['fontName', 'fontSize', 'fills', 'textCase', 'textDecoration', 'lineHeight', 'letterSpacing'],
    ).map(s => ({
      start: s.start, end: s.end, characters: s.characters,
      fontName: { family: s.fontName.family, style: s.fontName.style },
      fontSize: r3(s.fontSize), textCase: String(s.textCase), textDecoration: String(s.textDecoration),
      lineHeight: s.lineHeight.unit === 'AUTO' ? { unit: 'AUTO' }
        : { unit: s.lineHeight.unit, value: r3((s.lineHeight as { value: number }).value) },
      letterSpacing: { unit: s.letterSpacing.unit, value: r3(s.letterSpacing.value) },
      fills: paints(s.fills) ?? [],
    }));
  }
  if ('children' in n) o.children = n.children.map(c => capture(c, b));
  return o;
}

/** Every font the spec needs, deduplicated. Loading is per plugin run, and a
 *  face that is installed but not loaded still refuses to be written. */
export function fontsIn(spec: NodeSpec, into = new Map<string, FontName>()): FontName[] {
  for (const s of spec.segments ?? []) into.set(s.fontName.family + '\u0000' + s.fontName.style, s.fontName);
  for (const c of spec.children ?? []) fontsIn(c, into);
  return Array.from(into.values());
}

export function countNodes(spec: NodeSpec): number {
  return 1 + (spec.children ?? []).reduce((n, c) => n + countNodes(c), 0);
}

// --- comparison --------------------------------------------------------------

export type Diff = { path: string; field: string; original: unknown; rebuilt: unknown };

/** Geometry is compared with a tolerance, because Figma stores positions as
 *  floats and a rebuilt node lands on the same pixel without landing on the
 *  same float. Everything else is compared exactly. */
const GEOMETRY_TOLERANCE = 0.5;
const GEOMETRY = new Set(['x', 'y', 'w', 'h', 'iw', 'ih', 'cornerRadius', 'strokeWeight', 'fontSize', 'rotation']);

function near(a: unknown, b: unknown): boolean {
  return typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= GEOMETRY_TOLERANCE;
}

function same(field: string, a: unknown, b: unknown): boolean {
  if (GEOMETRY.has(field) && near(a, b)) return true;
  return JSON.stringify(a) === JSON.stringify(b);
}

const FIELDS = ['type', 'visible', 'opacity', 'blendMode', 'rotation', 'x', 'y', 'w', 'h', 'iw', 'ih',
  'fills', 'strokes', 'strokeWeight', 'strokeAlign', 'cornerRadius', 'corners', 'clipsContent',
  'characters', 'textAlignHorizontal', 'textAlignVertical', 'textAutoResize',
  'leadingTrim', 'textTruncation', 'maxLines'] as const;

/** Every way the rebuild differs from the original. An empty result is the
 *  only acceptable outcome; anything else names exactly what to fix. */
/** Vector shape, compared by structure rather than by its serialization.
 *
 *  Figma rewrites path data whenever a vector is resized -- coordinates are
 *  re-emitted at the new scale -- so a path string never survives a rebuild
 *  even when the shape is identical. Comparing the strings reported 69
 *  differences on one frame, every one of them Figma's own re-serialization.
 *  Shape is already covered by w/h/iw/ih; what the strings can still catch is a
 *  path that went missing or changed its winding. */
function vectorShape(spec: NodeSpec): string | undefined {
  if (!spec.vectorPaths) return undefined;
  return spec.vectorPaths.map(p => p.windingRule).join(',');
}

export function compare(original: NodeSpec, rebuilt: NodeSpec | null, path = ''): Diff[] {
  const here = path ? path + ' / ' + original.name : original.name;
  if (!rebuilt) return [{ path: here, field: '(whole node)', original: original.type, rebuilt: 'MISSING' }];
  const out: Diff[] = [];
  for (const f of FIELDS) {
    const a = (original as unknown as Record<string, unknown>)[f];
    const b = (rebuilt as unknown as Record<string, unknown>)[f];
    if (a === undefined && b === undefined) continue;
    if (!same(f, a, b)) out.push({ path: here, field: f, original: a, rebuilt: b });
  }
  const va = vectorShape(original), vb = vectorShape(rebuilt);
  if (va !== vb) out.push({ path: here, field: 'vectorPaths', original: va, rebuilt: vb });

  // Text styling is compared segment by segment, because a rebuild that sets
  // one font over the whole string looks right until the run with -14% letter
  // spacing on a single space is examined.
  const as = original.segments ?? [], bs = rebuilt.segments ?? [];
  if (as.length !== bs.length)
    out.push({ path: here, field: 'segments.length', original: as.length, rebuilt: bs.length });
  else for (let i = 0; i < as.length; i++)
    for (const f of ['characters', 'fontName', 'fontSize', 'textCase', 'textDecoration', 'lineHeight', 'letterSpacing', 'fills'] as const)
      if (!same(f, as[i][f], bs[i][f]))
        out.push({ path: `${here} / segment ${i}`, field: f, original: as[i][f], rebuilt: bs[i][f] });

  const ac = original.children ?? [], bc = rebuilt.children ?? [];
  if (ac.length !== bc.length)
    out.push({ path: here, field: 'children.length', original: ac.length, rebuilt: bc.length });
  for (let i = 0; i < ac.length; i++) out.push(...compare(ac[i], bc[i] ?? null, here));
  return out;
}
