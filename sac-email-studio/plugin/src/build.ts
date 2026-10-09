/** Building one frame from the studio's manifest.
 *
 *  Everything here exists because a plugin runs INSIDE Figma and an MCP does
 *  not. The font list is the app's, so a face installed on the designer's
 *  machine is a face this can use -- which is the whole reason for the plugin.
 *  Image bytes come straight off the studio's own server, so there is no
 *  upload step and nothing leaves the machine.
 */
import type { Frame, Layer } from './brief';

const rgb = (h: string) => ({
  r: parseInt(h.slice(1, 3), 16) / 255,
  g: parseInt(h.slice(3, 5), 16) / 255,
  b: parseInt(h.slice(5, 7), 16) / 255,
});

/** What the app actually has, asked once. */
let available: FontName[] = [];
export async function loadFontIndex() { available = await figma.listAvailableFontsAsync()
  .then(f => f.map(x => x.fontName)); }

const has = (family: string, style: string) =>
  available.some(f => f.family === family && f.style === style);

/** The weight the manifest asks for, in the style names this machine has.
 *
 *  Figma writes them inconsistently -- 'Extra Bold' and 'ExtraBold' and
 *  'Black' all turn up -- so each weight has a list of spellings rather than
 *  one guess. Falling back a weight is better than falling back a family:
 *  the wrong weight of the right face still looks like the brand. */
const SPELLINGS: Record<number, string[]> = {
  900: ['Black', 'Heavy', 'ExtraBold', 'Extra Bold', 'Bold'],
  800: ['ExtraBold', 'Extra Bold', 'Black', 'Heavy', 'Bold', 'SemiBold', 'Semi Bold'],
  700: ['Bold', 'SemiBold', 'Semi Bold', 'Medium', 'Regular'],
  600: ['SemiBold', 'Semi Bold', 'Medium', 'Bold', 'Regular'],
  500: ['Medium', 'Regular', 'SemiBold', 'Semi Bold'],
  400: ['Regular', 'Book', 'Normal', 'Medium'],
};

export type Swap = { wanted: string; used: string };

export function faceFor(family: string, weight: number, swaps: Swap[]): FontName {
  const want = SPELLINGS[Math.round(weight / 100) * 100] ?? SPELLINGS[400];
  for (const style of want) if (has(family, style)) {
    if (style !== want[0]) swaps.push({ wanted: `${family} ${weight}`, used: `${family} ${style}` });
    return { family, style };
  }
  // The family is not here at all. Say so loudly -- this is the case that
  // made every display line in the SVG route come out substituted, and it is
  // the one a designer most needs to know about.
  for (const alt of ['Sofia Pro', 'Inter', 'Helvetica Neue', 'Arial']) {
    for (const style of want) if (has(alt, style)) {
      swaps.push({ wanted: `${family} ${weight}`, used: `${alt} ${style}` });
      return { family: alt, style };
    }
  }
  swaps.push({ wanted: `${family} ${weight}`, used: 'Inter Regular' });
  return { family: 'Inter', style: 'Regular' };
}

/** Every face a frame needs, loaded before a single character is written. */
export async function loadFaces(frames: Frame[], swaps: Swap[]) {
  const seen = new Map<string, FontName>();
  for (const f of frames) for (const l of f.layers) if (l.type === 'text') {
    const fn = faceFor(l.font, l.weight, swaps);
    seen.set(fn.family + '|' + fn.style, fn);
  }
  await Promise.all([...seen.values()].map(fn => figma.loadFontAsync(fn)));
}

const images = new Map<string, Image>();

/** The bytes, from the studio, as a Figma image. */
async function imageFor(origin: string, src: string): Promise<Image | null> {
  const got = images.get(src);
  if (got) return got;
  try {
    const res = await fetch(`${origin}/api/export-file/${encodeURIComponent(src)}`);
    if (!res.ok) return null;
    const img = figma.createImage(new Uint8Array(await res.arrayBuffer()));
    images.set(src, img);
    return img;
  } catch { return null; }
}

export async function buildFrame(spec: Frame, origin: string, swaps: Swap[]): Promise<FrameNode> {
  const frame = figma.createFrame();
  frame.name = spec.frame;
  frame.resize(spec.width, spec.height);
  frame.clipsContent = true;
  frame.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];

  for (const l of spec.layers) {
    const node = await node_(l, origin, swaps);
    if (node) frame.appendChild(node);
  }
  return frame;
}

async function node_(l: Layer, origin: string, swaps: Swap[]): Promise<SceneNode | null> {
  if (l.type === 'rect') {
    const r = figma.createRectangle();
    r.name = l.name;
    r.resize(l.width, l.height);
    r.x = l.x; r.y = l.y;
    r.fills = [{ type: 'SOLID', color: rgb(l.fill), opacity: l.opacity ?? 1 }];
    if (l.radius) r.cornerRadius = Math.min(l.radius, Math.min(l.width, l.height) / 2);
    // CSS turns clockwise, Figma turns anticlockwise. Rotating about the
    // centre rather than the corner, because a tag pinned by its corner
    // swings away from where the manifest put it.
    if (l.rotation) {
      const rad = (-l.rotation * Math.PI) / 180;
      const cx = l.x + l.width / 2, cy = l.y + l.height / 2;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      r.relativeTransform = [
        [cos, -sin, cx - cos * (l.width / 2) + sin * (l.height / 2)],
        [sin,  cos, cy - sin * (l.width / 2) - cos * (l.height / 2)],
      ];
    }
    return r;
  }

  if (l.type === 'image') {
    const img = await imageFor(origin, l.src);
    const r = figma.createRectangle();
    r.name = l.name;
    r.resize(l.width, l.height);
    r.x = l.x; r.y = l.y;
    if (l.radius) r.cornerRadius = l.radius;
    if (!img) { r.fills = [{ type: 'SOLID', color: { r: .8, g: .8, b: .8 } }]; return r; }
    // The manifest gives the visible box and, apart from it, where the image
    // has to be DRAWN to cover that box at its own aspect. Asking Figma to
    // FILL the box instead is exactly what skewed every photograph.
    const sx = l.width / l.draw.width, sy = l.height / l.draw.height;
    const tx = (l.x - l.draw.x) / l.draw.width, ty = (l.y - l.draw.y) / l.draw.height;
    r.fills = [{ type: 'IMAGE', imageHash: img.hash, scaleMode: 'CROP',
                 imageTransform: [[sx, 0, tx], [0, sy, ty]] }];
    return r;
  }

  const t = figma.createText();
  t.fontName = faceFor(l.font, l.weight, swaps);
  t.characters = l.text;
  t.fontSize = Math.max(1, l.size);
  t.lineHeight = { unit: 'PIXELS', value: Math.max(1, l.lineHeight) };
  t.letterSpacing = { unit: 'PIXELS', value: l.letterSpacing };
  t.fills = [{ type: 'SOLID', color: rgb(l.colour) }];
  // Height hugs, width does not.
  //
  //   A fixed box was measured against the font the STUDIO has. If this
  //   machine substitutes a wider face the words wrap inside a box that was
  //   never meant to hold two lines -- '& More' broke in half that way. The
  //   line may now run a little long; a wrap in the middle of a lockup is the
  //   worse of the two.
  t.textAutoResize = 'WIDTH_AND_HEIGHT';
  t.textAlignHorizontal = (l.align || 'left').toUpperCase() as TextNode['textAlignHorizontal'];
  t.name = l.name;
  t.x = l.x; t.y = l.y;
  return t;
}
