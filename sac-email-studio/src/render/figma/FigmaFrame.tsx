/** The shell every template compiled from a Figma frame renders in: the
 *  sheet's ground, the frame's photo at Figma's own crop, and the copy
 *  wrapped for smart placement -- so a compiled template gets photo framing
 *  and copy placement (docs/smart-placement.md) without opting in.
 *
 *  Children are the frame's layers, placed in the frame's own px (the shell
 *  scales the frame to the sheet). Everything passed as children is copy;
 *  marks the copy must avoid but that never move (a marquee band) go in
 *  `fixed`. A sheet taller than its frame (an email hero with its brand
 *  strip under it) passes `frameHeight` and draws the rest in `after`. */
import type { ReactNode } from 'react';
import { Ground } from '../../edit/Editable';
import { Picture } from '../../edit/Picture';
import { CopyBlock } from '../../edit/autoPlace';
import { useEdits } from '../../edit/store';
import type { Zone } from '../../model/compose';
import { cropOf, type FigmaLayout } from './layout';

export function FigmaFrame({ id, size, layout, zone, photo, background, frameHeight, fixed, after, centred, attrs, children }: {
  /** The asset's id: the sheet is `<id>/fill`, the copy block `<id>/copy`. */
  id: string;
  /** The sheet's px size. */
  size: [number, number];
  layout: FigmaLayout;
  zone: Zone;
  /** The frame's photo: its edit id, the design's own image, and that image's px size (for the crop). */
  photo?: { id: string; src: string; size: [number, number] };
  /** The sheet colour behind the photo. */
  background?: string;
  /** How much of the sheet's height the frame fills; all of it by default. */
  frameHeight?: number;
  /** Layers that stay put and that the copy keeps clear of. */
  fixed?: ReactNode;
  /** Sheet content below the frame, in the sheet's own px. */
  after?: ReactNode;
  /** Keep the copy exactly where it was designed; only the photo is framed.
   *  Otherwise free-standing copy -- centred in the design or not -- is
   *  aligned left, centre or right around the photo, along x only. */
  centred?: boolean;
  attrs?: Record<string, string>;
  children: ReactNode;
}) {
  const { edits } = useEdits();
  const [w, h] = size;
  const [fw, fh] = layout.size;
  const crop = photo && layout.frame.crop ? cropOf(layout.frame.crop, [fw, fh], photo.size) : undefined;
  return <Ground id={`${id}/fill`} className="sheet" {...attrs} style={{ width: w, height: h, position: 'relative',
    overflow: 'hidden', background: background ?? layout.frame.fill }}>
    <div style={{ position: 'absolute', width: fw, height: fh,
      transform: `scale(${w / fw},${(frameHeight ?? h) / fh})`, transformOrigin: 'top left' }}>
      {photo && <Picture id={photo.id} zone={zone} initialSrc={photo.src}
        focus={crop?.focus} initialScale={crop?.initialScale}
        style={{ position: 'absolute', inset: 0, width: fw, height: fh, overflow: 'hidden' }} />}
      {fixed}
      <CopyBlock id={`${id}/copy`} edits={edits} fixed={centred} sideways>{children}</CopyBlock>
    </div>
    {after}
  </Ground>;
}
