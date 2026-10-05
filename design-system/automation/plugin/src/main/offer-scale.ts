import derived from '../campaign/derived-invariants.json';
/** Cap height over font size for Quiet Sans all-caps. Measured, not authored:
 *  it is the stated conversion between a target cap height and the type size
 *  that produces it, so it is read from the corpus rather than written here. */
const CAP_OVER_FONT=((derived as {invariants:Array<{id:string;value:unknown}>})
 .invariants.find(i=>i.id==='cap-height-over-font-size')!.value) as number;
export type OfferScale={applied:number;want:number;clipped:boolean};
/** How far to rescale an already-placed lockup so its offer reaches the cap
 *  height a reference measured. Two things this gets right that the inline
 *  arithmetic did not:
 *
 *  It ENLARGES. A lockup fitted with min(w/W,h/H) fills one axis of its box
 *  exactly, so a clamp written against the fitted size is 1.0 by construction
 *  and the only mechanism that targets a measured cap height could never do
 *  anything but shrink. maxW/maxH are therefore measured bounds -- the block
 *  width the corpus states, and the frame below the type -- not the fitted size,
 *  and the result is free to exceed 1.
 *
 *  It compares like with like. A text node's render bounds ARE its cap height
 *  for all-caps display type; its bounding box is the line box, which is font
 *  size. Whichever the host gave, the target is converted into those units. */
export function offerScale(o:{capRatio:number;frameH:number;ink:number;fromRenderBounds:boolean;
 maxW:number;maxH:number;lockupW:number;lockupH:number}):OfferScale{
 const want=o.frameH*o.capRatio/(o.fromRenderBounds?1:CAP_OVER_FONT),by=want/o.ink;
 const room=Math.max(0,Math.min(o.maxW/o.lockupW,o.maxH/o.lockupH));
 const applied=Math.min(by,room);
 return {applied,want,clipped:applied<by*.995};
}
