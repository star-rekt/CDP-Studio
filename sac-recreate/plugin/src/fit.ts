/** Laying out the copy once it has been drawn and can be measured.
 *
 *  This exists because the first version did not do it. Type was sized from the
 *  reference's cap height and stacked by that same number, which assumes every
 *  line is one line tall and no wider than its box. Figma wraps: 'UP TO 70% OFF'
 *  came back two and a half lines tall, the stack walked straight through
 *  itself, and the offline check could not see any of it because it was reading
 *  the heights this plugin had written rather than the ones Figma produced.
 *
 *  So the geometry comes from the reference and the fitting happens on the
 *  canvas, against real measurements. Nothing here invents a position: the box
 *  and the alignment are the reference's, and this only makes the type fit
 *  inside them.
 */
export type Box = { x: number; y: number; w: number; h: number };

const MIN_SIZE = 9;

/** Shrink `t` until it sits on one line no wider than `w`. */
function unwrap(t: TextNode, w: number) {
  t.textAutoResize = 'WIDTH_AND_HEIGHT';
  for (let guard = 0; guard < 40; guard++) {
    const size = t.fontSize as number;
    if (t.width <= w || size <= MIN_SIZE) break;
    t.fontSize = Math.max(MIN_SIZE, Math.floor(size * Math.min(0.94, w / t.width)));
  }
}

/** Stack the frame's copy inside the box the reference recorded.
 *
 *  Returns what it had to do, so the frame can say so rather than quietly
 *  looking wrong. */
export function fitCopy(frame: FrameNode, box: Box, align: string): string[] {
  const lines = frame.children.filter(n => n.type === 'TEXT') as TextNode[];
  if (!lines.length) return [];
  const notes: string[] = [];
  const before = lines.map(t => t.fontSize as number);

  for (const t of lines) unwrap(t, box.w);

  // Gap scales with the stack, not with the frame, so a small format does not
  // get a hero's spacing.
  const gapOf = () => Math.max(2, lines.reduce((m, t) => Math.max(m, t.height), 0) * 0.22);
  const heightOf = () => lines.reduce((s, t) => s + t.height, 0) + gapOf() * (lines.length - 1);

  // Too tall for the recorded block: take everything down together, so the
  // ramp between the offer and the rest survives.
  for (let guard = 0; guard < 40 && heightOf() > box.h; guard++) {
    const k = Math.min(0.94, box.h / heightOf());
    let floored = true;
    for (const t of lines) {
      const next = Math.max(MIN_SIZE, Math.floor((t.fontSize as number) * k));
      if (next < (t.fontSize as number)) floored = false;
      t.fontSize = next;
    }
    if (floored) break;                       // every line is at the floor
  }

  let y = box.y;
  const gap = gapOf();
  for (const t of lines) {
    t.x = align === 'CENTER' ? box.x + (box.w - t.width) / 2
        : align === 'RIGHT' ? box.x + box.w - t.width
        : box.x;
    t.y = y;
    y += t.height + gap;
  }

  // The plate was sized to the block the reference recorded, before anything
  // was measured. Now that the type has been fitted it is usually smaller than
  // that, so a plate left at the recorded size is a slab with the copy floating
  // in one corner of it. Pull it in to what the type actually occupies.
  const plate = frame.children.find(n => n.name === 'copy plate');
  if (plate && 'resize' in plate) {
    const pad = Math.max(8, lines.reduce((m, t) => Math.max(m, t.height), 0) * 0.45);
    const x0 = Math.min(...lines.map(t => t.x)), y0 = Math.min(...lines.map(t => t.y));
    const x1 = Math.max(...lines.map(t => t.x + t.width));
    const y1 = Math.max(...lines.map(t => t.y + t.height));
    const px = Math.max(0, x0 - pad), py = Math.max(0, y0 - pad);
    plate.resize(
      Math.max(1, Math.min(frame.width - px, x1 - x0 + pad * 2)),
      Math.max(1, Math.min(frame.height - py, y1 - y0 + pad * 2)));
    plate.x = px; plate.y = py;
  }

  const shrank = lines.filter((t, i) => (t.fontSize as number) < before[i]).length;
  if (shrank) notes.push(`${shrank} of ${lines.length} copy line(s) were reduced to fit the `
    + 'recorded copy block without wrapping');
  if (y - gap > box.y + box.h + 1) notes.push('the copy still overflows its block at the minimum size');
  return notes;
}
