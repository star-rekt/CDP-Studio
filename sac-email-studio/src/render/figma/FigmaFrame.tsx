/** The shell every template compiled from a Figma frame renders in: the
 *  sheet's ground, the frame's photo at Figma's own crop, and the copy
 *  wrapped for smart placement -- so a compiled template gets photo framing
 *  and copy placement (docs/smart-placement.md) without opting in.
 *
 *  Children are the frame's layers, placed in the frame's own px (the shell
 *  scales the frame to the asset's size). Everything passed as children is
 *  copy; marks the copy must avoid but that never move (a marquee band) go
 *  in `fixed`. */
import type { ReactNode } from 'react';
import type { SheetAsset } from '../../sheet/types';
import { Ground } from '../../edit/Editable';
import { Picture } from '../../edit/Picture';
import { CopyBlock } from '../../edit/autoPlace';
import { useEdits } from '../../edit/store';
import { ZONE_LIST, photoFor } from '../../model/compose';
import { cropOf, type FigmaLayout } from './layout';

export function FigmaFrame({ asset, layout, photo, background, fixed, centred, children }: {
  asset: SheetAsset; layout: FigmaLayout;
  /** The design's own photo for the frame's image fill, and its px size (for the crop). */
  photo?: { src: string; size: [number, number] };
  /** The sheet colour behind the photo. */
  background?: string;
  /** Layers that stay put and that the copy keeps clear of. */
  fixed?: ReactNode;
  /** Keep the copy exactly where it was designed; only the photo is framed. */
  centred?: boolean;
  children: ReactNode;
}) {
  const { edits } = useEdits();
  const [w, h] = asset.size;
  const [fw, fh] = layout.size;
  const crop = photo && layout.frame.crop ? cropOf(layout.frame.crop, [fw, fh], photo.size) : undefined;
  const zone = ZONE_LIST.find(z => z.id === asset.media.photo) ?? photoFor('hike', 0);
  return <Ground id={`${asset.id}/fill`} className="sheet" style={{ width: w, height: h, position: 'relative',
    overflow: 'hidden', background: background ?? layout.frame.fill }}>
    <div style={{ position: 'absolute', width: fw, height: fh,
      transform: `scale(${w / fw},${h / fh})`, transformOrigin: 'top left' }}>
      {photo && <Picture id={`${asset.id}/background/photo`} zone={zone} initialSrc={photo.src}
        focus={crop?.focus} initialScale={crop?.initialScale}
        style={{ position: 'absolute', inset: 0, width: fw, height: fh, overflow: 'hidden' }} />}
      {fixed}
      <CopyBlock id={`${asset.id}/copy`} edits={edits} fixed={centred}>{children}</CopyBlock>
    </div>
  </Ground>;
}
