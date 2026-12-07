/** A product row's colour swatches (the template lab puts one in place of a board's swatch group): flat chips of the
 *  product's own colours -- primary, secondary, tertiary... one a chip, as many as the board's set has -- read off the
 *  row's pictures as they're shown (its stills; only a GIF's frames when the row has no still), and read again whenever
 *  a picture in the row changes. Centred in the board's swatch frame, at the board's chip size, roundness, gap and
 *  height in it; fewer colours, fewer chips, still centred. Never a picture: a chip is a colour. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { paletteOf } from '../../../edit/swatch';

export function CdpSwatches({ id, box, count, size, radius, gap, top }: {
  id: string; box: CSSProperties; count: number; size: [number, number]; radius: number; gap: number; top: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [colours, setColours] = useState<string[]>([]);
  useEffect(() => {
    const el = ref.current;
    const row = el?.closest('.band') ?? el?.closest('.sheet');
    if (!el || !row) return;
    const read = () => {
      const shown = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0 && !i.closest('.removed');
      const stills = [...row.querySelectorAll<HTMLImageElement>('.pic img')].filter(i => !i.closest('[data-gif]') && shown(i));
      // No still in the row: its GIFs' first frames (the swatches never animate).
      const frames = [...row.querySelectorAll<HTMLElement>('[data-gif]')].map(g => g.querySelector('img')).filter((i): i is HTMLImageElement => !!i && shown(i));
      const next = paletteOf(stills.length ? stills : frames, count);
      setColours(c => c.join('|') === next.join('|') ? c : next);
    };
    read();
    // A picture swapped, uploaded, removed or loaded in the row: read again.
    const mo = new MutationObserver(read);
    mo.observe(row, { subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'class'] });
    row.addEventListener('load', read, true);
    return () => { mo.disconnect(); row.removeEventListener('load', read, true); };
  }, [count]);
  return <div ref={ref} data-swatches={id} style={{ ...box, display: 'flex', justifyContent: 'center', alignItems: 'flex-start',
    gap, paddingTop: top, boxSizing: 'border-box', pointerEvents: 'none' }}>
    {colours.map((c, i) => <div key={i} data-swatch={i} style={{ width: size[0], height: size[1], borderRadius: radius, background: c, flexShrink: 0 }} />)}
  </div>;
}
