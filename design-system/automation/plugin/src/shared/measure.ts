/** Pure colour and rectangle arithmetic, shared by every layer.
 *
 *  These were copied into seven files as the project grew: the sRGB
 *  linearisation existed three times (canvas.ts, placement.ts, ui.ts), the
 *  relative-luminance formula twice, rect overlap three times (placement.ts,
 *  principles.ts, exploration-render.ts) and the rgb-to-hex conversion twice.
 *  Three copies of one formula is three places for it to drift.
 *
 *  Deliberately free of the Figma host so the UI bundle, the pure checkers and
 *  the main thread can all import it.
 */

export type Box = { x: number; y: number; width: number; height: number };

/** Round to three decimals. Every measured ratio in the corpus is stored at
 *  this precision, so the same rounding has to be used when deriving one. */
export const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** 0-1 channel triple to #RRGGBB. */
export const hex = (c: { r: number; g: number; b: number }) =>
  '#' + [c.r, c.g, c.b].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');

/** sRGB companding, the inverse gamma step WCAG specifies. */
const lin = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };

/** WCAG relative luminance of an #rrggbb string. Returns null for a malformed
 *  colour rather than a misleading 0, which reads as pure black. */
export function luminance(h: string): number | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255);
}

/** Luminance of a colour assumed well-formed, for internal call sites that
 *  have already validated it. */
export const lum = (h: string) => luminance(h) ?? 0;

/** WCAG contrast ratio between two #rrggbb colours. */
export const contrastRatio = (a: string, b: string) => {
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Saturation as the HSV S component: 0 for any grey, including white and
 *  black. Used to tell an accent field from a texture. */
export const saturation = (h: string) => {
  const n = parseInt(h.replace('#', ''), 16);
  const r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx === 0 ? 0 : (mx - mn) / mx;
};

/** Intersection area of two boxes, 0 when they do not meet. */
export const overlapArea = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

export const area = (b: Box) => Math.max(0, b.width) * Math.max(0, b.height);
