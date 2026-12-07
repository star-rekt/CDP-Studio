/** Whether a colour swatch is drawn (a product row's `swatches…/swatch…` slots, template lab): a picture a designer put
 *  in it, yes; removed by hand, no; otherwise as the campaign's feed says -- the fill gave it one of the brief's
 *  colourways, or it has none and isn't drawn. A bare board (no feed) shows its own. A swatch group with none drawn is
 *  taken out, and what follows it closes up. */
import { useContext } from 'react';
import { useEdits, picOf } from './store';
import { FeedCtx } from './feed';

export function useSwatchShown() {
  const { edits } = useEdits();
  const feed = useContext(FeedCtx);
  return (slot: string) => {
    const p = edits.pic[slot] ? picOf(edits, slot) : undefined;
    if (p?.url || p?.zone) return true;
    if (p?.hidden) return false;
    return feed?.swatch ? feed.swatch(slot) !== null : true;
  };
}

/** A colourway's chip, read off its shot (the user, 2026-12-07: a swatch shows the product's colours, not a crop of
 *  it): the shot's background is what its edges are; the product is everything clearly unlike it; its colours, one or
 *  two -- a second only when it's a quarter of the product or more and plainly another colour (tan/grey) -- as a solid
 *  fill or two halves. The CSS background, or undefined when nothing can be read (the shot isn't loaded). */
export function chipOf(img: HTMLImageElement): string | undefined {
  if (!img.naturalWidth) return undefined;
  const N = 64, c = document.createElement('canvas');
  c.width = N; c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }); if (!g) return undefined;
  const k = Math.min(N / img.naturalWidth, N / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
  g.drawImage(img, (N - w) / 2, (N - h) / 2, w, h);
  let px: Uint8ClampedArray;
  try { px = g.getImageData(0, 0, N, N).data; } catch { return undefined; }
  type C = [number, number, number];
  const at = (i: number): C => [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
  const seen = (i: number) => px[i * 4 + 3] > 128;
  const far = (a: C, b: C) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // The ground: the median of the image's own edge (inside the drawn area).
  const x0 = Math.ceil((N - w) / 2), y0 = Math.ceil((N - h) / 2), x1 = Math.floor((N + w) / 2) - 1, y1 = Math.floor((N + h) / 2) - 1;
  const edge: C[] = [];
  for (let x = x0; x <= x1; x++) for (const y of [y0, y1]) if (seen(y * N + x)) edge.push(at(y * N + x));
  for (let y = y0; y <= y1; y++) for (const x of [x0, x1]) if (seen(y * N + x)) edge.push(at(y * N + x));
  const median = (l: C[]): C => [0, 1, 2].map(j => l.map(v => v[j]).sort((a, b) => a - b)[l.length >> 1]) as C;
  const ground = edge.length ? median(edge) : undefined;
  const all: C[] = [];
  for (let i = 0; i < N * N; i++) if (seen(i)) all.push(at(i));
  let product = ground ? all.filter(v => far(v, ground) > 48) : all;
  if (product.length < all.length * 0.03) product = all;
  if (!product.length) return undefined;
  // Two colours by k-means, from the two samples farthest apart.
  let a = product[0], b = product.reduce((m, v) => far(v, a) > far(m, a) ? v : m, a);
  a = product.reduce((m, v) => far(v, b) > far(m, b) ? v : m, b);
  let A: C[] = [], B: C[] = [];
  for (let it = 0; it < 8; it++) {
    A = []; B = [];
    for (const v of product) (far(v, a) <= far(v, b) ? A : B).push(v);
    const mean = (l: C[], d: C): C => l.length ? [0, 1, 2].map(j => l.reduce((t, v) => t + v[j], 0) / l.length) as C : d;
    a = mean(A, a); b = mean(B, b);
  }
  if (B.length > A.length) { [A, B] = [B, A]; [a, b] = [b, a]; }
  const css = (v: C) => `rgb(${v.map(Math.round).join(', ')})`;
  return B.length >= product.length * 0.25 && far(a, b) > 60 ? `linear-gradient(135deg, ${css(a)} 50%, ${css(b)} 50%)` : css(a);
}
