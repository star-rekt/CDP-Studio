/** A CDP hero's background as a slot: the board's own (a gradient, textures
 *  blended over it -- not one photo) until a picture or a GIF is picked, then
 *  that, with everything on the hero over it. A background has no surface of
 *  its own (on Cardiff's hero, the GIF's frames lie over it), so a click on
 *  any bare part of the hero -- not on a photo, a logo, a line of copy or a
 *  button -- selects it. */
import { useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { Picture } from '../../../edit/Picture';
import { useEdits } from '../../../edit/store';
import { Movable } from '../../../edit/Editable';
import { CopyBlock } from '../../../edit/autoPlace';
import type { Zone } from '../../../model/compose';

/** The hero, drawn as it is: a click that lands on none of its slots selects its background. */
export function CdpHeroClick({ background, children }: { background: string; children: ReactNode }) {
  const api = useEdits(), wrap = useRef<HTMLDivElement>(null);
  const click = (e: MouseEvent) => {
    if (api.mode !== 'edit') return;
    const hit = (e.target as Element).closest('[data-id]');
    if (hit && wrap.current?.contains(hit)) return;
    e.stopPropagation();
    api.select(background);
  };
  return <div ref={wrap} style={{ display: 'contents' }} onClick={click}>{children}</div>;
}

export function CdpBackground({ id, zone, box, board, bare, hero }: {
  id: string; zone: Zone; box: CSSProperties;
  /** The board's background and what's on it, as drawn. */
  board: ReactNode;
  /** What's on it, without the background. */
  bare: ReactNode;
  /** The background is the hero frame's own: a click on its bare art selects it. */
  hero?: boolean;
}) {
  const api = useEdits();
  const pic = api.edits.pic[id], gif = api.edits.gif?.[id];
  const chosen = !!gif || (!!(pic?.url || pic?.zone) && !pic?.hidden);
  const drawn = chosen ? <><Picture id={id} zone={zone} slot style={{ ...box, overflow: 'hidden' }} />{bare}</> : board;
  return hero ? <CdpHeroClick background={id}>{drawn}</CdpHeroClick> : drawn;
}

/** A button -- its pill or picture, its label, an arrow -- moved as one: a drag on it (not on
 *  its words, which stay editable; Alt-drag moves from them too). */
export function CdpMove({ id, children }: { id: string; children: ReactNode }) {
  return <Movable id={id} style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}>{children}</Movable>;
}

/** A section's copy group (its lines, its brush stroke, its button) as one block, which smart
 *  placement moves clear of the subject of the photo under it (autoPlace.tsx). */
export function CdpCopyBlock({ id, children }: { id: string; children: ReactNode }) {
  const { edits } = useEdits();
  return <CopyBlock id={id} edits={edits}>{children}</CopyBlock>;
}
