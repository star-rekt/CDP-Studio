/** A placed picture's own edit -- shared by the model test page (ModelPage.tsx) and the studio's Build: drag to pan,
 *  zoom, turn, Straighten, Reset. Writes only the picture's own fields (rotate, zoom, pan, upright) inside its layer. */
import type { ImageOverride } from './FigmaModel';

/** Starts a pan: the screen's drag turned back into the layer's own px (the turns of the layer and its ancestors, as
 *  Picture's crop does). `scale`: the zoom the page is shown at (CSS zoom), so a drag of 100 screen px is 100/scale layer px. */
export function startPan(el: HTMLElement, e: { clientX: number; clientY: number }, cur: ImageOverride, set: (pan: [number, number]) => void, scale = 1) {
  let [a, b, c, d] = [1, 0, 0, 1];
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
    const m = getComputedStyle(n).transform.match(/^matrix\(([^)]+)\)/)?.[1].split(',').map(Number);
    if (m) [a, b, c, d] = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d];
  }
  const det = a * d - b * c, k = Math.sqrt(Math.abs(det)) || 1, x0 = e.clientX, y0 = e.clientY, p0 = cur.pan ?? [0, 0];
  const move = (m: PointerEvent) => {
    if (Math.hypot(m.clientX - x0, m.clientY - y0) < 3) return;
    const x = (m.clientX - x0) / scale, y = (m.clientY - y0) / scale;
    const lx = det ? (d * x - c * y) * k / det : x, ly = det ? (-b * x + a * y) * k / det : y;
    set([p0[0] + lx / el.offsetWidth, p0[1] + ly / el.offsetHeight]);
  };
  const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
}

/** A picture with its own edits dropped (the layer's placement and swap stay). */
export const withoutEdits = (img: ImageOverride): ImageOverride => { const { rotate: _r, zoom: _z, pan: _p, upright: _u, ...rest } = img; return rest; };

/** The wheel's zoom for a picture. */
export const wheelZoom = (img: ImageOverride, deltaY: number) => Math.max(0.2, Math.min(4, (img.zoom ?? 1) - deltaY * 0.002));

/** The rotation and zoom sliders and Straighten / Reset; `children` go on the button row. */
export function ImageControls({ img, patch, reset, children }: { img: ImageOverride; patch: (p: Partial<ImageOverride>) => void; reset: () => void; children?: React.ReactNode }) {
  return <>
    <label>Rotation {(img.rotate ?? 0).toFixed(1)}°<input type="range" min={-45} max={45} step={0.1} value={img.rotate ?? 0} onChange={e => patch({ rotate: +e.target.value })} style={{ width: '100%' }} /></label>
    <label>Zoom {(img.zoom ?? 1).toFixed(2)}×<input type="range" min={0.2} max={4} step={0.01} value={img.zoom ?? 1} onChange={e => patch({ zoom: +e.target.value })} style={{ width: '100%' }} /></label>
    <div style={{ display: 'flex', gap: 6 }}>
      <button onClick={() => patch({ upright: true, rotate: 0 })}>Straighten</button>
      <button onClick={reset}>Reset</button>
      {children}
    </div>
  </>;
}
