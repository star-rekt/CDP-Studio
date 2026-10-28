/** Compile Figma frames into layout files: every layer's exact box, rotation,
 *  fill and text style, read from Figma's own node JSON -- so a template
 *  places its layers from Figma's numbers instead of numbers retyped by hand.
 *
 *    npm run figma:pull              every frame in src/data/figma/frames.json
 *    npm run figma:pull flash-hero   just that one
 *
 *  Writes src/data/figma/<slug>.json (committed: geometry only, no token)
 *  and a 1x render of the frame to dev/bump-preview/figma/<slug>.png
 *  (gitignored) for the position overlay. Needs FIGMA_TOKEN, read the same
 *  way the gallery reads it. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { api } from '../server/figmaGallery.ts';
import type { FigmaLayout, FigmaLayer } from '../src/render/figma/layout.ts';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'src/data/figma');
const PNG = join(ROOT, 'dev/bump-preview/figma');

type Frame = { slug: string; file: string; node: string };
type Box = { x: number; y: number; width: number; height: number };
type Paint = { type: string; visible?: boolean; opacity?: number; color?: { r: number; g: number; b: number; a: number };
  scaleMode?: string; imageTransform?: number[][] };
type Node = {
  id: string; name: string; type: string; visible?: boolean; rotation?: number;
  absoluteBoundingBox?: Box; fills?: Paint[]; cornerRadius?: number; opacity?: number;
  characters?: string; style?: Record<string, unknown>; children?: Node[];
  characterStyleOverrides?: number[]; styleOverrideTable?: Record<string, Record<string, unknown>>;
};

/** Characters Figma styles differently from the rest of their run (a
 *  tightened space, say), as [from, to) ranges with what changes. */
const runsOf = (n: Node) => {
  const at = n.characterStyleOverrides ?? [], table = n.styleOverrideTable ?? {};
  const runs: { key: number; from: number; to: number }[] = [];
  at.forEach((key, i) => {
    const last = runs.at(-1);
    if (last && last.key === key && last.to === i) last.to++;
    else if (key) runs.push({ key, from: i, to: i + 1 });
  });
  return runs.map(({ key, from, to }) => ({ from, to, style: Object.fromEntries(Object.entries(table[key] ?? {})
    .filter(([k]) => k !== 'fills').map(([k, v]) => [k, typeof v === 'number' ? r2(v) : v])) }))
    .filter(r => Object.keys(r.style).length);
};

const r2 = (n: number) => Math.round(n * 100) / 100;
const hex = (p?: Paint) => {
  if (!p?.color) return undefined;
  const c = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0');
  const a = (p.color.a ?? 1) * (p.opacity ?? 1);
  return `#${c(p.color.r)}${c(p.color.g)}${c(p.color.b)}${a < 1 ? c(a) : ''}`.toUpperCase();
};

/** An image fill and, when it's cropped, the crop (Figma's imageTransform). */
const imageOf = (n: Node) => {
  const f = n.fills?.find(f => f.type === 'IMAGE' && f.visible !== false);
  return f ? { image: true, ...(f.imageTransform ? { crop: f.imageTransform.map(r => r.map(v => +v.toFixed(5))) } : null) } : null;
};

function compile(frame: Node, file: string): FigmaLayout {
  const origin = frame.absoluteBoundingBox!;
  const layers: Record<string, FigmaLayer> = {};
  const walk = (n: Node, parent: string | null, shown: boolean) => {
    const b = n.absoluteBoundingBox;
    const visible = shown && n.visible !== false;
    if (b && n !== frame) {
      const solid = n.fills?.find(f => f.type === 'SOLID' && f.visible !== false);
      const s = n.style ?? {};
      layers[n.id] = {
        name: n.name, type: n.type, parent, visible,
        x: r2(b.x - origin.x), y: r2(b.y - origin.y), w: r2(b.width), h: r2(b.height),
        ...(n.rotation ? { rotation: r2(n.rotation * 180 / Math.PI) } : null),
        ...(solid ? { fill: hex(solid) } : null),
        ...imageOf(n),
        ...(n.cornerRadius ? { radius: r2(n.cornerRadius) } : null),
        ...(n.type === 'TEXT' ? { text: {
          chars: n.characters ?? '',
          family: String(s.fontFamily), weight: Number(s.fontWeight), size: r2(Number(s.fontSize)),
          lineHeight: r2(Number(s.lineHeightPx)), letterSpacing: r2(Number(s.letterSpacing ?? 0)),
          align: String(s.textAlignHorizontal ?? 'LEFT') as 'LEFT', valign: String(s.textAlignVertical ?? 'TOP') as 'TOP',
          resize: String(s.textAutoResize ?? 'NONE') as 'NONE', trim: s.leadingTrim === 'CAP_HEIGHT',
          ...(runsOf(n).length ? { runs: runsOf(n) } : null),
        } } : null),
      };
    }
    for (const c of n.children ?? []) walk(c, n === frame ? null : n.id, visible);
  };
  walk(frame, null, true);
  return { source: { file, node: frame.id, name: frame.name }, size: [r2(origin.width), r2(origin.height)],
    frame: { ...(hex(frame.fills?.find(f => f.type === 'SOLID')) ? { fill: hex(frame.fills!.find(f => f.type === 'SOLID')) } : null), ...imageOf(frame) },
    layers };
}

const frames: Frame[] = JSON.parse(await readFile(join(OUT, 'frames.json'), 'utf8'));
const only = process.argv[2];
await mkdir(PNG, { recursive: true });
for (const f of frames.filter(f => !only || f.slug === only)) {
  const res = await api<{ nodes: Record<string, { document: Node }> }>(
    `/files/${f.file}/nodes?ids=${encodeURIComponent(f.node)}`);
  const layout = compile(res.nodes[f.node].document, f.file);
  await writeFile(join(OUT, `${f.slug}.json`), JSON.stringify(layout, null, 1) + '\n');
  const img = await api<{ images: Record<string, string> }>(
    `/images/${f.file}?ids=${encodeURIComponent(f.node)}&format=png&scale=1`);
  const png = Buffer.from(await (await fetch(img.images[f.node])).arrayBuffer());
  await writeFile(join(PNG, `${f.slug}.png`), png);
  console.log(`${f.slug}: ${Object.keys(layout.layers).length} layers, ${layout.size.join('x')}`);
}
