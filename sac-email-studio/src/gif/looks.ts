/** A GIF's look, from small pieces: how the images move, and how each one
 *  sits in the slot. Shuffle steps through designed pairs of them, the way the
 *  gif-lab's Shuffle steps through transitions -- never the one you're on. */
import type { GifImage, GifRecipe } from './recipe';

type Motion = NonNullable<GifRecipe['motion']>;
type Treatment = Pick<GifImage, 'background' | 'bgColor' | 'shadow' | 'fit' | 'scale'>;

export const MOTIONS: { id: string; name: string; motion: Motion }[] = [
  // The designers' own carousel (POC goggles, read from Figma Motion): a 1.2 s hold, a 0.3 s linear push.
  { id: 'carousel', name: 'Carousel', motion: { transition: 'push', direction: 'left', ease: 'linear', hold: 1.2, move: 0.3 } },
  { id: 'flipbook', name: 'Flipbook', motion: { transition: 'cut', hold: 1.2, move: 0 } },
  { id: 'crossfade', name: 'Crossfade', motion: { transition: 'fade', ease: 'easeInOut', hold: 1.2, move: 0.4 } },
  { id: 'slide', name: 'Slide in', motion: { transition: 'slide', direction: 'left', ease: 'easeInOut', hold: 1.2, move: 0.4 } },
  { id: 'zoom', name: 'Zoom', motion: { transition: 'zoom', ease: 'easeInOut', hold: 1.2, move: 0.4 } },
];

export const TREATMENTS: { id: string; name: string; keyed?: boolean; treatment: Treatment }[] = [
  { id: 'as-shot', name: 'As shot', treatment: { background: 'retain', shadow: 'none', fit: 'cover', scale: 1 } },
  // The CDP emails' own off-white (Patagonia's product frames).
  { id: 'framed', name: 'Framed', treatment: { background: 'color', bgColor: '#f3f4ef', shadow: 'none', fit: 'contain', scale: 0.86 } },
  { id: 'product', name: 'Product', keyed: true,
    treatment: { background: 'cutout', bgColor: '#f3f4ef', shadow: 'contact', fit: 'contain', scale: 0.8 } },
];

/** The designed pairs Shuffle steps through, in order. */
const LOOKS = [['carousel', 'as-shot'], ['flipbook', 'as-shot'], ['crossfade', 'framed'], ['carousel', 'product'],
  ['slide', 'framed'], ['zoom', 'as-shot'], ['crossfade', 'product'], ['carousel', 'framed']] as const;

const idOf = (motion: string, treatment: string) => `${motion}+${treatment}`;
export const lookName = (look = '') => {
  const [m, t] = look.split('+');
  return [MOTIONS.find(x => x.id === m)?.name, TREATMENTS.find(x => x.id === t)?.name].filter(Boolean).join(' · ');
};

/** Every image keyed, so a product treatment has an outline to sit on. */
const keyed = (gif: GifRecipe) => gif.images.every(i => i.source);

/** The recipe in this look: its motion, and each image's treatment (its picture kept). */
export function withLook(gif: GifRecipe, motionId: string, treatmentId: string): GifRecipe {
  const motion = MOTIONS.find(x => x.id === motionId)!.motion;
  const t = TREATMENTS.find(x => x.id === treatmentId)!;
  return { ...gif, look: idOf(motionId, treatmentId), motion: { ...motion },
    // An image that isn't keyed shows its original under a product treatment's framing.
    images: gif.images.map(i => ({ src: i.src, source: i.source, ...t.treatment,
      ...(t.keyed && !i.source ? { background: 'color' as const, shadow: 'none' as const } : {}) })) };
}

/** The next designed look after this one, skipping product looks until the images are keyed. */
export function shuffle(gif: GifRecipe): GifRecipe {
  const offered = LOOKS.filter(([, t]) => !TREATMENTS.find(x => x.id === t)!.keyed || keyed(gif));
  const at = offered.findIndex(([m, t]) => idOf(m, t) === gif.look);
  const [m, t] = offered[(at + 1) % offered.length];
  return withLook(gif, m, t);
}

/** A new GIF for a slot: its own photo first, in the first look. */
export const startGif = (images: GifImage[]): GifRecipe => withLook({ images }, ...LOOKS[0]);
