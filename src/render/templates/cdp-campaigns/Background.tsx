/** A CDP hero's background as a slot: the board's own (a gradient, textures
 *  blended over it -- not one photo) until a picture or a GIF is picked, then
 *  that, with everything on the hero over it. A background has no surface of
 *  its own to click, so in edit mode a small "Background" handle selects it;
 *  the handle isn't part of the artwork or its export. */
import type { CSSProperties, ReactNode } from 'react';
import { Picture } from '../../../edit/Picture';
import { useEdits } from '../../../edit/store';
import type { Zone } from '../../../model/compose';

export function CdpBackground({ id, zone, box, board, bare }: {
  id: string; zone: Zone; box: CSSProperties;
  /** The board's background and what's on it, as drawn. */
  board: ReactNode;
  /** What's on it, without the background. */
  bare: ReactNode;
}) {
  const api = useEdits();
  const pic = api.edits.pic[id], gif = api.edits.gif?.[id];
  const chosen = !!gif || (!!(pic?.url || pic?.zone) && !pic?.hidden);
  return <>
    {chosen ? <><Picture id={id} zone={zone} slot style={{ ...box, overflow: 'hidden' }} />{bare}</> : board}
    {api.mode === 'edit' && <button type="button" className="cdp-bg-handle" title="Swap this hero's background for a picture or GIF"
      style={{ position: 'absolute', left: Number(box.left ?? 0) + 8, top: Number(box.top ?? 0) + 8 }}
      onClick={e => { e.stopPropagation(); api.select(id); }}>Background</button>}
  </>;
}
