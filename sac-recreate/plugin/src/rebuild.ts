import type { NodeSpec, PaintSpec, Matrix } from './spec';
import { SWAP } from './relocate';

/** Image hashes for published components, resolved once per run.
 *
 *  A variation names a photograph by its component key because turning a key
 *  into a hash needs an await and the variation layer is pure. This is where
 *  that debt is paid, and it is cached because the same photograph is usually
 *  wanted by several frames. */
const swapped = new Map<string, string | null>();
export async function resolveSwaps(spec: NodeSpec): Promise<string[]> {
  const notes: string[] = [];
  const keys = new Set<string>();
  (function find(n: NodeSpec) {
    for (const f of n.fills ?? [])
      if (f.type === 'IMAGE') {
        const h = (f as unknown as { imageHash: string | null }).imageHash;
        if (h && h.startsWith(SWAP)) keys.add(h.slice(SWAP.length));
      }
    for (const c of n.children ?? []) find(c);
  })(spec);
  for (const key of keys) {
    if (swapped.has(key)) continue;
    try {
      const comp = await figma.importComponentByKeyAsync(key);
      let hash: string | null = null;
      (function w(x: BaseNode) {
        if (hash) return;
        if ('fills' in x && Array.isArray((x as GeometryMixin).fills))
          for (const f of (x as GeometryMixin).fills as Paint[])
            if (f.type === 'IMAGE' && f.imageHash && f.visible !== false) { hash = f.imageHash; return; }
        if ('children' in x) (x as ChildrenMixin).children.forEach(w);
      })(comp);
      swapped.set(key, hash);
      if (!hash) notes.push('published image ' + key.slice(0, 8) + ' carries no image fill');
    } catch (e) {
      swapped.set(key, null);
      notes.push('could not reach published image ' + key.slice(0, 8) + ': '
        + (e instanceof Error ? e.message : String(e)));
    }
  }
  return notes;
}

/** Builds a node from a spec. Nothing is inferred, chosen or improved: every
 *  value written comes from the spec, and anything the spec does not carry is
 *  left at Figma's default and reported by the comparison.
 */

const rgb = (hex: string) => ({
  r: parseInt(hex.slice(1, 3), 16) / 255,
  g: parseInt(hex.slice(3, 5), 16) / 255,
  b: parseInt(hex.slice(5, 7), 16) / 255,
});

export type Issue = { path: string; what: string };

function toPaint(p: PaintSpec): Paint | null {
  const common = { visible: p.visible, opacity: p.opacity, blendMode: p.blendMode as BlendMode };
  if (p.type === 'SOLID') return { ...common, type: 'SOLID', color: rgb((p as { color: string }).color) };
  if (p.type === 'IMAGE') {
    let i = p as { scaleMode: string; imageHash: string | null; imageTransform: Matrix | null;
                   scalingFactor: number | null; rotation: number };
    if (!i.imageHash) return null;
    // A paint naming a component key rather than a hash: resolveSwaps must have
    // run first. Unresolved, the fill is dropped rather than drawn wrong.
    if (i.imageHash.startsWith(SWAP)) {
      const real = swapped.get(i.imageHash.slice(SWAP.length));
      if (!real) return null;
      i = { ...i, imageHash: real };
    }
    // Built as one literal: an ImagePaint's fields are read-only once it
    // exists. A CROP paint without its matrix throws 'crop is not initialized'
    // -- the matrix IS the crop, so a CROP spec that lost it is not a crop.
    return {
      ...common, type: 'IMAGE',
      scaleMode: i.scaleMode as ImagePaint['scaleMode'], imageHash: i.imageHash,
      ...(i.scaleMode === 'CROP' && i.imageTransform ? { imageTransform: i.imageTransform as Transform } : {}),
      // On every image paint, not only TILE. It is the bitmap's own pixel
      // scale -- a 2x asset reports 0.5 -- and dropping it on a FILL left
      // every photograph at scalingFactor 1.
      ...(i.scalingFactor ? { scalingFactor: i.scalingFactor } : {}),
      ...(i.rotation ? { rotation: i.rotation } : {}),
    } as ImagePaint;
  }
  const g = p as { gradientStops?: { position: number; color: string; a: number }[]; gradientTransform?: Matrix | null };
  if (!g.gradientStops) return null;
  return { ...common, type: p.type as 'GRADIENT_LINEAR',
    gradientStops: g.gradientStops.map(s => ({ position: s.position, color: { ...rgb(s.color), a: s.a } })),
    gradientTransform: (g.gradientTransform ?? [[1, 0, 0], [0, 1, 0]]) as Transform };
}

const paintsOf = (list: PaintSpec[] | undefined): Paint[] =>
  (list ?? []).map(toPaint).filter((p): p is Paint => !!p);

/** The node's own size, falling back to the bounding box only when the spec
 *  carries none.
 *
 *  Written as an explicit undefined check rather than `spec.iw || spec.w`,
 *  because a zero dimension is real and `||` discards it: a LINE is
 *  one-dimensional and its height IS zero, so the fallback handed it the
 *  bounding-box height of a rotated rule and a 1.81x25.64 separator was
 *  rebuilt as a 27x27 blob. */
const iw = (spec: NodeSpec) => typeof spec.iw === 'number' ? spec.iw : spec.w;
const ih = (spec: NodeSpec) => typeof spec.ih === 'number' ? spec.ih : spec.h;

/** Places a node so its axis-aligned bounding box lands where the spec says.
 *
 *  x and y are set first, then rotation, then the difference between where the
 *  box ended up and where it belongs is corrected. Rotation is about the node's
 *  own origin, so setting position before rotating puts a rotated node
 *  somewhere else entirely — the 180-degree vector in the gold marks moves by
 *  its own height. Measuring and correcting avoids having to reimplement
 *  Figma's transform maths. */
function place(n: SceneNode, spec: NodeSpec, origin: { x: number; y: number }) {
  // The captured transform carries position AND rotation, relative to the
  // nearest frame -- which is the node's parent here, because groups are
  // transparent for transforms and are formed after their children. Applying
  // it is exact, and it is the only thing that rotates a group's children:
  // reading `rotation` off a child of a group turned 4.028 degrees gives that
  // same 4.028, but setting x/y first and rotating about the node's own origin
  // does not put it where the group did.
  if (spec.rt && 'relativeTransform' in n) {
    try {
      (n as FrameNode).relativeTransform = [
        [spec.rt[0][0], spec.rt[0][1], origin.x + spec.rt[0][2]],
        [spec.rt[1][0], spec.rt[1][1], origin.y + spec.rt[1][2]],
      ] as Transform;
      return;
    } catch { /* fall through to x/y below */ }
  }
  const wantX = origin.x + spec.x, wantY = origin.y + spec.y;
  n.x = wantX;
  n.y = wantY;
  if (spec.rotation && 'rotation' in n) (n as FrameNode).rotation = spec.rotation;
  const b = n.absoluteBoundingBox;
  const parent = n.parent && 'absoluteBoundingBox' in n.parent
    ? (n.parent as FrameNode).absoluteBoundingBox : null;
  if (!b || !parent) return;
  n.x += wantX - (b.x - parent.x);
  n.y += wantY - (b.y - parent.y);
}

function common(n: SceneNode, spec: NodeSpec) {
  n.name = spec.name;
  if (spec.visible === false) n.visible = false;
  if (spec.opacity !== 1 && 'opacity' in n) n.opacity = spec.opacity;
  if (spec.blendMode && spec.blendMode !== 'PASS_THROUGH' && spec.blendMode !== 'NORMAL' && 'blendMode' in n)
    n.blendMode = spec.blendMode as BlendMode;
  if ('fills' in n && spec.fills) (n as GeometryMixin).fills = paintsOf(spec.fills);
  if ('strokes' in n && spec.strokes) {
    (n as GeometryMixin).strokes = paintsOf(spec.strokes);
    if (typeof spec.strokeWeight === 'number') (n as GeometryMixin).strokeWeight = spec.strokeWeight;
    if (spec.strokeAlign) (n as GeometryMixin).strokeAlign = spec.strokeAlign as 'CENTER';
    if (spec.strokeCap && 'strokeCap' in n) (n as VectorNode).strokeCap = spec.strokeCap as StrokeCap;
    if (spec.strokeJoin && 'strokeJoin' in n) (n as VectorNode).strokeJoin = spec.strokeJoin as StrokeJoin;
  } else if ('strokes' in n) (n as GeometryMixin).strokes = [];
  if (spec.corners && 'topLeftRadius' in n) {
    const c = n as RectangleNode;
    [c.topLeftRadius, c.topRightRadius, c.bottomRightRadius, c.bottomLeftRadius] = spec.corners;
  } else if (spec.cornerRadius && 'cornerRadius' in n) (n as RectangleNode).cornerRadius = spec.cornerRadius;
  if (spec.effects && 'effects' in n) (n as BlendMixin).effects = spec.effects as readonly Effect[];
}

async function buildText(spec: NodeSpec, issues: Issue[], path: string): Promise<TextNode> {
  const t = figma.createText();
  // The first segment's font has to be set before characters, or the text node
  // is written in whatever face it defaulted to and every later range set is
  // applied on top of the wrong metrics.
  const first = spec.segments?.[0];
  if (first) t.fontName = first.fontName as FontName;
  t.characters = spec.characters ?? '';
  if (spec.textAlignHorizontal) t.textAlignHorizontal = spec.textAlignHorizontal as 'LEFT';
  if (spec.textAlignVertical) t.textAlignVertical = spec.textAlignVertical as 'TOP';
  if (typeof spec.paragraphSpacing === 'number') t.paragraphSpacing = spec.paragraphSpacing;
  // Every SAC text node is CAP_HEIGHT; the default is NONE, and leaving it
  // there made every rebuilt line 1.5 to 2.5 times too tall -- 172 against a
  // measured 117 at 177px over a 171.8px line height. Positioned by the
  // top-left of that box, every line then sat low by a different amount
  // depending on its size, which is the whole of "text all over the place".
  //
  // Set before the per-range styling, on the principle that a property which
  // changes the line box should be in place before anything is measured
  // against it. This is NOT a verified fix for the one text node whose PERCENT
  // line height still comes back at 1.2x -- reordering made no difference when
  // the same case was reproduced in Inter, and the node that fails is set in
  // Quiet Sans, which no host available here can load. Recorded as open.
  if (spec.leadingTrim && 'leadingTrim' in t)
    try { (t as unknown as { leadingTrim: string }).leadingTrim = spec.leadingTrim; }
    catch (e) { issues.push({ path, what: 'leadingTrim rejected: ' + (e instanceof Error ? e.message : String(e)) }); }
  if (spec.textTruncation && 'textTruncation' in t)
    try { t.textTruncation = spec.textTruncation as 'DISABLED'; } catch { /* older host */ }
  if (typeof spec.maxLines === 'number' && 'maxLines' in t)
    try { t.maxLines = spec.maxLines; } catch { /* older host */ }

  for (const s of spec.segments ?? []) {
    const end = Math.min(s.end, t.characters.length);
    if (s.start >= end) continue;
    try {
      t.setRangeFontName(s.start, end, s.fontName as FontName);
      t.setRangeFontSize(s.start, end, s.fontSize);
      t.setRangeTextCase(s.start, end, s.textCase as TextCase);
      t.setRangeTextDecoration(s.start, end, s.textDecoration as TextDecoration);
      t.setRangeLineHeight(s.start, end, s.lineHeight as LineHeight);
      t.setRangeLetterSpacing(s.start, end, s.letterSpacing as LetterSpacing);
      if (s.fills.length) t.setRangeFills(s.start, end, paintsOf(s.fills));
    } catch (e) {
      issues.push({ path, what: `text range ${s.start}-${s.end}: ${e instanceof Error ? e.message : String(e)}` });
    }
  }
  // Sizing last: textAutoResize changes how a resize behaves, so setting it
  // before the width is set collapses a fixed-width block.
  if (spec.textAutoResize === 'NONE' || spec.textAutoResize === 'HEIGHT') {
    t.textAutoResize = spec.textAutoResize;
    try { t.resize(spec.w, spec.textAutoResize === 'NONE' ? spec.h : t.height); } catch { /* keep natural size */ }
  } else t.textAutoResize = 'WIDTH_AND_HEIGHT';
  return t;
}

/** Build one node and its subtree into `parent`, positioned against `origin`
 *  (the parent frame's own top-left, in parent coordinates). */
export async function rebuild(
  spec: NodeSpec, parent: FrameNode | PageNode, origin: { x: number; y: number }, issues: Issue[], path = '',
): Promise<SceneNode | null> {
  const here = path ? path + ' / ' + spec.name : spec.name;

  // A group has no geometry of its own -- Figma derives its bounds from its
  // children -- so the children are built first and grouped afterwards.
  //
  // Groups are NEVER flattened, even when they carry nothing of their own. A
  // flattened group changes the shape of the tree, and the comparison walks
  // the tree: the original's 17 nodes came back as 13, every later sibling
  // shifted by one, and the diff then reported a GROUP against a TEXT for the
  // rest of the frame. Every one of those differences was an artefact of the
  // flattening rather than anything wrong with the picture.
  if (spec.type === 'GROUP') {
    const kids: SceneNode[] = [];
    for (const c of spec.children ?? []) {
      // origin is passed through unchanged: a group introduces no coordinate
      // space of its own, so its children are already in the frame's.
      const n = await rebuild(c, parent, origin, issues, here);
      if (n) kids.push(n);
    }
    if (kids.length === 0) return null;
    const g = figma.group(kids, parent as BaseNode & ChildrenMixin);
    g.name = spec.name;
    if (spec.opacity !== 1) g.opacity = spec.opacity;
    if (spec.blendMode !== 'PASS_THROUGH') g.blendMode = spec.blendMode as BlendMode;
    if (spec.effects) g.effects = spec.effects as readonly Effect[];
    if (spec.visible === false) g.visible = false;
    return g;
  }

  if (spec.type === 'BOOLEAN_OPERATION') {
    const kids: SceneNode[] = [];
    for (const c of spec.children ?? []) {
      const n = await rebuild(c, parent, origin, issues, here);
      if (n) kids.push(n);
    }
    if (!kids.length) return null;
    const op = spec.booleanOperation ?? 'UNION';
    const make = op === 'SUBTRACT' ? figma.subtract : op === 'INTERSECT' ? figma.intersect
      : op === 'EXCLUDE' ? figma.exclude : figma.union;
    const b = make.call(figma, kids, parent as BaseNode & ChildrenMixin);
    common(b, spec);
    return b;
  }

  let n: SceneNode;
  switch (spec.type) {
    case 'FRAME': case 'COMPONENT': case 'INSTANCE': {
      const f = figma.createFrame();
      parent.appendChild(f);
      f.resize(Math.max(0.01, iw(spec)), Math.max(0.01, ih(spec)));
      f.clipsContent = spec.clipsContent ?? true;
      f.fills = spec.fills ? paintsOf(spec.fills) : [];
      common(f, spec);
      // An INSTANCE is rebuilt as a frame. The published component it points at
      // may not exist here, and swapping in a different component would be a
      // substitution rather than a rebuild. Recorded so the comparison's type
      // difference is explained rather than mysterious.
      if (spec.type !== 'FRAME') issues.push({ path: here, what: `rebuilt as a FRAME; the original is a ${spec.type}` });
      for (const c of spec.children ?? []) await rebuild(c, f, { x: 0, y: 0 }, issues, here);
      n = f;
      break;
    }
    case 'TEXT':
      n = await buildText(spec, issues, here);
      parent.appendChild(n);
      common(n, spec);
      break;
    case 'LINE': {
      // A line is one-dimensional: height is always zero and the mark is its
      // stroke, not a fill. Rebuilding it as a vector and resizing to its own
      // size produced a 27x27 blob where a 1.81x25.64 rule belonged -- the
      // separator between CODE and SHOP NOW simply disappeared.
      const l = figma.createLine();
      parent.appendChild(l);
      try { l.resize(Math.max(0.01, iw(spec)), 0); } catch { /* degenerate */ }
      common(l, spec);
      if (spec.strokeCap) l.strokeCap = spec.strokeCap as StrokeCap;
      n = l;
      break;
    }
    case 'VECTOR': case 'STAR': case 'POLYGON': {
      const v = figma.createVector();
      parent.appendChild(v);
      // The network first, because vectorPaths is a derived view that does not
      // round-trip: see NodeSpec.vectorNetwork. Paths remain the fallback for a
      // node the host gave no network for.
      let set = false;
      if (spec.vectorNetwork) {
        try { await v.setVectorNetworkAsync(spec.vectorNetwork as VectorNetwork); set = true; }
        catch (e) { issues.push({ path: here, what: 'vector network rejected: ' + (e instanceof Error ? e.message : String(e)) }); }
      }
      if (!set && spec.vectorPaths && spec.vectorPaths.length) {
        try { v.vectorPaths = spec.vectorPaths as VectorPaths; }
        catch (e) { issues.push({ path: here, what: 'vector path rejected: ' + (e instanceof Error ? e.message : String(e)) }); }
      }
      // Intrinsic size, not the bounding box: see NodeSpec.iw.
      try { v.resize(Math.max(0.01, iw(spec)), Math.max(0.01, ih(spec))); }
      catch { /* degenerate */ }
      common(v, spec);
      n = v;
      break;
    }
    case 'ELLIPSE': {
      const e = figma.createEllipse();
      parent.appendChild(e);
      e.resize(Math.max(0.01, iw(spec)), Math.max(0.01, ih(spec)));
      common(e, spec);
      n = e;
      break;
    }
    default: {
      const r = figma.createRectangle();
      parent.appendChild(r);
      r.resize(Math.max(0.01, iw(spec)), Math.max(0.01, ih(spec)));
      common(r, spec);
      if (spec.type !== 'RECTANGLE')
        issues.push({ path: here, what: `no rebuild for ${spec.type}; drawn as a rectangle` });
      n = r;
      break;
    }
  }
  place(n, spec, origin);
  return n;
}

/** Rebuild one captured top-level node onto a page.
 *
 *  A board holds more than frames -- loose text, vector rules, instances -- and
 *  all of it is part of the board, so anything that is not a frame goes through
 *  the same rebuild as a child would. */
export async function rebuildFrame(spec: NodeSpec, page: PageNode, at: { x: number; y: number }):
  Promise<{ node: SceneNode; issues: Issue[] }> {
  const issues: Issue[] = [];
  if (spec.type !== 'FRAME' && spec.type !== 'COMPONENT' && spec.type !== 'INSTANCE') {
    const n = await rebuild({ ...spec, x: 0, y: 0 }, page, at, issues, '');
    if (!n) throw Error(`nothing could be rebuilt for ${spec.name} (${spec.type})`);
    return { node: n, issues };
  }
  const f = figma.createFrame();
  page.appendChild(f);
  f.name = spec.name;
  f.resize(Math.max(1, iw(spec)), Math.max(1, ih(spec)));
  f.x = at.x; f.y = at.y;
  f.clipsContent = spec.clipsContent ?? true;
  f.fills = spec.fills ? paintsOf(spec.fills) : [];
  if (spec.effects) f.effects = spec.effects as readonly Effect[];
  for (const c of spec.children ?? []) await rebuild(c, f, { x: 0, y: 0 }, issues, spec.name);
  return { node: f, issues };
}
