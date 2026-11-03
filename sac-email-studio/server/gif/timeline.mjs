/** Time, as pure functions of a validated recipe.
 *
 *  A loop is N holds with N-1 transitions between them; the restart from the
 *  last image back to the first is a cut, which is what the Figma carousel's
 *  stepped translateX does. `stateAt` is what the renderer draws at time t and
 *  `schedule` is the list of times capture photographs, with each frame's GIF
 *  delay. Neither touches the clock, so a frame is reproducible. */

export const EASE = {
  linear: p => p,
  easeInOut: p => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2),
};

export const durationOf = r => {
  const n = r.images.length;
  return n * r.motion.hold + (n - 1) * r.motion.move;
};

/** What is on screen at t (seconds, wrapped into the loop). `progress` is
 *  already eased; 0 means `from` alone, 1 means `to` alone. */
export function stateAt(r, t) {
  const { hold, move, ease } = r.motion, n = r.images.length;
  const D = durationOf(r);
  const at = ((t % D) + D) % D;
  const step = hold + move;
  // A moment that is meant to be the start of a clip can land a hair before it
  // (3 * 1.2 is 3.5999999999999996), which would show the clip before it.
  const i = Math.min(n - 1, Math.floor(at / step + 1e-9));
  const into = at - i * step;
  if (i === n - 1 || into < hold || move === 0) return { from: i, to: i, progress: 0, index: i };
  const p = EASE[ease]((into - hold) / move);
  return { from: i, to: i + 1, progress: p, index: p >= 0.5 ? i + 1 : i };
}

export const hasVideo = r => r.images.some(i => i.kind === 'video');

/** Seconds the clip in cell i has been playing at time t: zero until its hold
 *  begins (the incoming tween shows its first frame), then running through the
 *  hold and out through its outgoing tween. The renderer adds the clip's own
 *  `start` and wraps or clamps to its length. */
export function clipElapsed(r, i, t) {
  const D = durationOf(r), at = ((t % D) + D) % D;
  return Math.max(0, at - i * (r.motion.hold + r.motion.move));
}

/** Frames to capture. A still recipe: one frame per hold, and (move * fps - 1) between each
 *  pair so the last tween sample is the next hold itself. Delays are whole
 *  centiseconds (a GIF cannot say otherwise); rounding error is carried
 *  forward instead of accumulating, so the loop's length stays true.
 *  A recipe with a video is sampled at every 1/fps instead. */
export function schedule(r) {
  const { hold, move, fps } = r.motion, n = r.images.length;
  if (hasVideo(r)) {
    const count = Math.round(durationOf(r) * fps);
    let carry = 0;
    return Array.from({ length: count }, (_, k) => {
      const want = 100 / fps + carry, cs = Math.max(2, Math.round(want));
      carry = want - cs;
      return { t: k / fps, delayCs: cs };
    });
  }
  const steps = move === 0 ? 0 : Math.max(1, Math.round(move * fps));
  const frames = [];
  for (let i = 0; i < n; i++) {
    const t0 = i * (hold + move), tweens = i < n - 1 && steps > 0;
    // A hold that leads into a tween also covers the tween's first interval
    // (the tween's own frames start at interval 1), so the spans add up to
    // hold + move exactly.
    frames.push({ t: t0, span: hold + (tweens ? move / steps : 0) });
    if (tweens) for (let j = 1; j < steps; j++)
      frames.push({ t: t0 + hold + (move * j) / steps, span: move / steps });
  }
  // Spans are seconds; a GIF wants whole centiseconds, so round and carry
  // the error forward.
  let carry = 0;
  return frames.map(f => {
    const want = f.span * 100 + carry;
    const cs = Math.max(2, Math.round(want));
    carry = want - cs;
    return { t: f.t, delayCs: cs };
  });
}

export const totalCs = r => schedule(r).reduce((a, f) => a + f.delayCs, 0);
