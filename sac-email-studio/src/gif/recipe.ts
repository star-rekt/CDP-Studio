/** A photo slot as a GIF: the gif-lab's recipe without what the slot supplies.
 *
 *  The slot is the canvas: its own box, whatever its size and wherever it sits
 *  (a module, a whole header, a small block). So a slot keeps only its images,
 *  how they move and its accent; `toRecipe` adds the box and the result is a
 *  gif-lab recipe (server/gif/validate.mjs) for the preview, the .gif and the
 *  Figma Motion export alike. Field names and values are the gif-lab's own. */
import type { Recipe } from '../../server/gif/validate.mjs';

export type GifImage = {
  /** What's drawn: a library photo (/photos/…), a stored file (/api/gif/file/…). */
  src: string;
  /** Before its background was keyed out: what a re-key starts from. */
  source?: string;
  background?: Recipe['images'][number]['background'];
  bgColor?: string;
  shadow?: Recipe['images'][number]['shadow'];
  /** Its shadow's strength and shape (the gif-lab's; opacity is the strength). */
  shadowOpts?: Partial<Recipe['images'][number]['shadowOpts']>;
  fit?: Recipe['images'][number]['fit'];
  scale?: number;
};

export type GifRecipe = {
  images: GifImage[];
  motion?: Partial<Omit<Recipe['motion'], 'fps'>>;
  indicator?: Partial<Recipe['indicator']>;
  /** The Shuffle look it came from (src/gif/looks.ts), its pieces' ids. */
  look?: string;
  /** Remove background: on, every image is a cut-out (its original in `source`),
   *  an image added later too. Not a gif-lab field: the cut-outs are. */
  cutOut?: boolean;
};

/** The full gif-lab recipe for a slot of this size. */
export const toRecipe = ({ cutOut: _, ...gif }: GifRecipe, box: { w: number; h: number }, name = 'slot'): unknown => ({
  name,
  canvas: { w: Math.round(box.w), h: Math.round(box.h), background: { type: 'color', value: '#ffffff' } },
  // A slot clips what moves in it: the photo it replaces never spilled out either.
  form: 'frame',
  slot: { x: 0, y: 0, w: Math.round(box.w), h: Math.round(box.h) },
  images: gif.images.map(({ source: _, ...image }) => image),
  motion: gif.motion ?? {},
  indicator: gif.indicator ?? {},
  dither: gif.images.some(i => (i.background ?? 'retain') === 'retain'),
});
