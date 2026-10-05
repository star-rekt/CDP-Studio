// A reference board's interpreted role spec.
//
// Measurement can say where a rectangle is; it cannot say what the rectangle
// IS. Every failure of the geometry-only approach was a role confusion: a
// 456x93 code-plate texture used as the hero photograph, forty wordmark
// letterforms replayed as structure, a paper texture and a full-bleed photo
// treated identically because both cover the frame.
//
// So a board is interpreted once, by something that can look at it, and the
// result is cached here. At runtime the plugin only replays — no model, no
// network, no token.

export type Role =
  | "photo-bleed"    // the photograph IS the background
  | "texture"        // a full-frame surface treatment, not imagery
  | "photo-tile"     // one of several photographs in a grid
  | "copy-field"     // a shape that holds the copy
  | "accent-field"   // a colour field
  | "plate";         // backs a short line; the renderer supplies its own

export type SpecElement = {
  role: Role;
  rect: [number, number, number, number];   // x, y, w, h as frame fractions
  radius?: number | null;
  strokeColor?: string | null;
  strokeW?: number | null;                  // fraction of the element's width
  path?: Array<{ windingRule: string; data: string }> | null;
  fill?: string | null;                      // for a field or texture
};

export type ReferenceSpec = {
  fileKey: string;
  nodeId: string;
  board: string;
  size: [number, number];
  /** Child count and geometry hash. A board edited after interpretation is
   *  stale, and the plugin says so rather than replaying something else. */
  fingerprint: string;
  archetype: string;
  ground: { role: "texture" | "photo-bleed" | "accent-field"; fill?: string | null } | null;
  elements: SpecElement[];
  copy: {
    rect: [number, number, number, number];
    align: "left" | "centre" | "right";
    tone: "ink" | "cream";
    offerLines: number;
    capHeight: number | null;
  } | null;
  accent: { hue: string; roles: string[] } | null;
  /** The campaign's signature device: a distinctive outline the designer
   *  applies to the dominant image. Carried across formats so a board grounded
   *  on a hero (which uses plain tiles) still reads as the same campaign. */
  signature?: {
    describedAs: string;
    path: Array<{ windingRule: string; data: string }>;
    nativeSize: [number, number];
    strokeColor: string | null;
    strokeW: number | null;
    applyTo: "largest-photo" | "all-photos" | "none";
    observedOn: string[];
    why: string;
  } | null;
  /** What was deliberately left out, and why. Reviewable rather than silent. */
  ignored: Array<{ what: string; count?: number; why: string }>;
  interpretedAt: string;
};

export type SpecIndex = { schemaVersion: number; specs: ReferenceSpec[] };

/** Child count plus rounded geometry of the top elements. Cheap, and changes
 *  when the board is meaningfully edited. */
export function fingerprintOf(childCount: number, boxes: Array<[number, number, number, number]>): string {
  let a = 2166136261 ^ childCount;
  for (const b of boxes) for (const v of b) a = Math.imul(a ^ Math.round(v * 1000), 16777619);
  return (a >>> 0).toString(16);
}

export function findSpec(index: SpecIndex, fileKey: string, nodeId?: string | null,
  target?: [number, number]): ReferenceSpec | undefined {
  const inFile = index.specs.filter(s => s.fileKey === fileKey);
  if (!inFile.length) return undefined;
  if (nodeId) {
    const exact = inFile.find(s => s.nodeId === nodeId);
    if (exact) return exact;
  }
  // Otherwise the board closest in shape to what is being built. Picking the
  // board with the most elements returned a 1440x920 collage for every format,
  // which is how the campaign's own social treatment disappeared.
  if (target) {
    const a = target[0] / target[1];
    return inFile.slice().sort((x, y) =>
      Math.abs(x.size[0] / x.size[1] - a) - Math.abs(y.size[0] / y.size[1] - a))[0];
  }
  return inFile.slice().sort((a, b) => b.elements.length - a.elements.length)[0];
}

/** Which specs cover a link, for reporting what is and is not interpreted. */
export function specCoverage(index: SpecIndex, fileKeys: string[]) {
  const have = new Set(index.specs.map(s => s.fileKey));
  return { interpreted: fileKeys.filter(k => have.has(k)), missing: fileKeys.filter(k => !have.has(k)) };
}
