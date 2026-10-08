/** The pieces every SAC asset is actually made of, taken off the published
 *  boards rather than derived from their bounding boxes.
 *
 *  Measured rects tell you where a thing sits. They do not tell you that the
 *  cream has a grain over it, that the offer sets on ONE line, that the code
 *  line is half the offer with 'CODE' a weight lighter, or that the paid
 *  social carries a stepped window outlined in green. Those are the design,
 *  and they only come from looking at the board.
 */
import { BRAND } from '../../model/compose';
import { stack } from '../../fonts';
import { Editable } from '../../edit/Editable';
import STEP from '../../data/stepped-window.json';

export const INK = '#2E2E2E';     // the boards' button and display ink
export const GRAIN = '/Topo.png';

/** The grain the cream and the accent fields carry. Multiply at low opacity,
 *  tiled -- the recipe the design system records for it. */
export const grainStyle = (opacity = 0.07): React.CSSProperties => ({
  position: 'absolute', inset: 0, backgroundImage: `url(${GRAIN})`,
  backgroundRepeat: 'repeat', backgroundSize: '760px',
  mixBlendMode: 'multiply', opacity, pointerEvents: 'none',
});

export const Grain = ({ opacity }: { opacity?: number }) => <div style={grainStyle(opacity)} />;

/** 'CODE CHILLY20' — CODE a weight lighter than the code itself, both on one
 *  line, about half the offer's size. */
export function CodeLine({ id, code, px, color = INK }: {
  id: string; code: string; px: number; color?: string;
}) {
  const [word, ...rest] = code.split(/\s+/);
  return (
    <div style={{ display: 'flex', gap: px * 0.22, alignItems: 'baseline', whiteSpace: 'nowrap' }}>
      <Editable id={`${id}/word`} style={{ fontFamily: stack('Quiet Sans'), fontWeight: 400,
        fontSize: px, lineHeight: 1, color, letterSpacing: -0.5 }}>{word}</Editable>
      {rest.length > 0 && (
        <Editable id={`${id}/code`} style={{ fontFamily: stack('Quiet Sans'), fontWeight: 800,
          fontSize: px, lineHeight: 1, color, letterSpacing: -0.5 }}>{rest.join(' ')}</Editable>
      )}
    </div>
  );
}

/** The charcoal pill. Orange is the email's button; the site assets use this. */
export const Pill = ({ id, children, px }: { id: string; children: string; px: number }) => (
  <Editable id={id} style={{ fontFamily: stack('Quiet Sans'), fontWeight: 700, fontSize: px,
    lineHeight: 1, color: BRAND.white, background: INK, borderRadius: px * 0.38,
    padding: `${px * 0.55}px ${px * 1.15}px`, display: 'inline-block', whiteSpace: 'nowrap' }}>
    {children}
  </Editable>
);

/** The stepped window: the signature shape on SAC paid social. The path and
 *  its 7px green stroke are the published vector, scaled to the frame. */
export function SteppedWindow({ w, h, fill = '#1A1A1AE8' }: {
  w: number; h: number; fill?: string;
}) {
  // The published path fills the RIGHT of its box and bites a staircase out of
  // the left -- it is the window the photograph shows through. On the board
  // the dark panel is on the left with the staircase down its right edge, so
  // the shape is mirrored and the whole frame carries it: one continuous
  // green line that runs the frame and steps inward, not a panel plus a
  // separate keyline.
  return (
    <svg width={w} height={h} viewBox={`0 0 ${STEP.width} ${STEP.height}`}
         preserveAspectRatio="none"
         style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none',
                  transform: 'scaleX(-1)' }}>
      <path d={STEP.path} fill={fill} stroke={STEP.stroke}
            strokeWidth={STEP.strokeWeight} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** The wordmark, as published. The kit only has the dark lockup, so on a dark
 *  panel it is knocked out rather than left unreadable -- the boards carry a
 *  white version of the same mark. Swap in the real reversed asset when the
 *  library publishes one. */
export const Wordmark = ({ w, onDark }: { w: number; onDark?: boolean }) => (
  <img src="/logos/sac-logo.png" alt="Steep &amp; Cheap"
       style={{ width: w, display: 'block',
                filter: onDark ? 'brightness(0) invert(1)' : undefined }} />
);
