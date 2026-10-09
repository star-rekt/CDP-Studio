/** A template is a design outlook, declared as data.
 *
 *  Not a replica of a board. Rebuilding SC26_0047's hero in JSX gave a
 *  faithful one-off that could not be varied, reused or reasoned about: to
 *  change where the copy sits you edit a component, and to add a third
 *  template you write a third component. That is not modular and it does not
 *  iterate.
 *
 *  So the reference boards are read for two things only -- the VOCABULARY of
 *  decisions a SAC asset can make, and the EVIDENCE of which combinations are
 *  real -- and a template is one set of choices over that vocabulary. One
 *  renderer draws any template, so:
 *
 *    a variation is a spec delta, not a new component
 *    a new template is a new object, not new code
 *    two templates can be diffed, because they are the same shape
 *
 *  Formats collapse into CLASSES. A hero and a mobile hero make the same
 *  decisions at different sizes; a GT, a CB and a text banner are all one bar.
 *  A template declares its outlook per class, not per format, which is what
 *  stops sixteen formats becoming sixteen special cases.
 */

export type Klass = 'hero' | 'social' | 'tile' | 'bar' | 'badge' | 'strip' | 'email';

export const CLASS_OF: Record<string, Klass> = {
  'hero-desktop': 'hero', 'hero-mobile': 'hero',
  'paid-social-1x1': 'social', 'paid-social-4x5': 'social', 'paid-social-9x16': 'social',
  'cplp-tile': 'tile',
  'gt': 'bar', 'cb': 'bar', 'text-banner': 'bar',
  'text-banner-mobile': 'bar', 'compact-mobile': 'bar',
  'plp-badging-mock': 'badge', 'pdp-badging-mock': 'badge',
  'logo-strip': 'strip',
  'email-hero': 'email', 'email-body': 'email',
};
export const classOf = (format: string): Klass => CLASS_OF[format] ?? 'bar';

/* ---- the vocabulary, harvested from the published boards ---------------- */

/** What the asset sits on. */
export type Ground = 'cream-grain' | 'photo-bleed' | 'accent-grain' | 'white';

/** How the urgency line is set. */
export type Urgency = 'caps' | 'brush' | 'none';

/** The shape the offer takes. */
export type OfferShape =
  | 'single'          // EXTRA 20% OFF, one line
  | 'lead-over'       // EXTRA / 20% OFF
  | 'prefix-stacked'  // UP TO (small, two lines) beside 75% OFF
  | 'ticket';         // on a tilted punched card

/** The call to action. */
export type Button = 'pill-charcoal' | 'pill-orange' | 'pill-outline' | 'none';

/** What closes the asset off. */
export type Closing = 'none' | 'brand-strip' | 'wordmark';

/** How photography is used. */
export type Photo =
  | 'bleed'     // the picture is the frame
  | 'collage'   // tiles, where the board measured them
  | 'window'    // seen through the stepped window, on paper
  | 'none';

export type Outlook = {
  ground: Ground;
  photo: Photo;
  copyAt: 'left' | 'right' | 'centre';
  urgency: Urgency;
  offer: OfferShape;
  /** Fraction of the frame's height the offer's cap occupies. */
  offerScale: number;
  code: boolean;
  button: Button;
  closing: Closing;
  /** Which tone the copy takes. 'auto' reverses it over photography. */
  tone: 'ink' | 'cream' | 'auto';
  /** This class's own accent, where the board does not use the template's.
   *  SC26_0060 runs orange on its hero and green on its paid social and email
   *  hero -- a template carrying one accent cannot say that, and saying it
   *  wrong is how the social lost the green outline its window is drawn in. */
  accent?: string;
};

export type TemplateSpec = {
  id: string;
  name: string;
  type: string;
  /** The board the vocabulary was read off, for provenance. */
  groundedIn: string;
  why: string;
  accent: string;
  /** The outlook per class. A class the template does not declare falls back
   *  to `bar`, which is the simplest thing that can carry a line of type. */
  classes: Partial<Record<Klass, Outlook>>;
};

const BAR: Outlook = {
  ground: 'accent-grain', photo: 'none', copyAt: 'centre', urgency: 'none',
  offer: 'single', offerScale: 0.30, code: false, button: 'none',
  closing: 'none', tone: 'cream',
};

/* ---- the two templates, as choices over that vocabulary ----------------- */

export const SPECS: TemplateSpec[] = [
  {
    id: 'sc26_0060', name: 'Bump — cream and collage', type: 'bump',
    groundedIn: 'SC26_0060 Wk35-36 Bump',
    why: 'The widest board in the corpus: 15 of the 16 measured formats, and '
       + 'the only one carrying hero-mobile. Its outlook is paper-first — cream '
       + 'with a grain, type set on the paper rather than on the photograph.',
    accent: '#F14222',
    classes: {
      hero: { ground: 'cream-grain', photo: 'collage', copyAt: 'left', urgency: 'caps',
              offer: 'single', offerScale: 0.105, code: true, button: 'pill-charcoal',
              closing: 'none', tone: 'ink' },
      // Read off the board rather than assumed: cream paper, green accent,
      // and the photograph seen through the stepped window rather than
      // bleeding behind everything. It had the flash sale's outlook with the
      // window laid over the top as a dark slab, which buried the type.
      social: { ground: 'cream-grain', photo: 'window', copyAt: 'left', urgency: 'caps',
                offer: 'lead-over', offerScale: 0.115, code: true, button: 'pill-charcoal',
                closing: 'wordmark', tone: 'ink', accent: '#79AC41' },
      tile: { ground: 'accent-grain', photo: 'none', copyAt: 'centre', urgency: 'none',
              offer: 'single', offerScale: 0.26, code: false, button: 'none',
              closing: 'none', tone: 'cream' },
      bar: BAR,
      badge: { ...BAR, ground: 'white', tone: 'ink', offerScale: 0.10 },
      strip: { ...BAR, ground: 'cream-grain', tone: 'ink', closing: 'brand-strip' },
    },
  },
  {
    id: 'sc26_0047', name: 'Flash sale — photograph and brush', type: 'flash-sale',
    groundedIn: 'SC26_0047 Winter in July Flash Sale',
    why: 'Carries 13 formats including text-banner-mobile, which SC26_0060 does '
       + 'not, so the pair covers all 16. Its outlook is photograph-first — the '
       + 'picture is the whole frame and the type is set into it.',
    accent: '#F14222',
    classes: {
      hero: { ground: 'photo-bleed', photo: 'bleed', copyAt: 'right', urgency: 'brush',
              offer: 'prefix-stacked', offerScale: 0.165, code: false, button: 'pill-orange',
              closing: 'none', tone: 'ink' },
      social: { ground: 'photo-bleed', photo: 'bleed', copyAt: 'right', urgency: 'brush',
                offer: 'prefix-stacked', offerScale: 0.155, code: false, button: 'none',
                closing: 'brand-strip', tone: 'cream' },
      tile: { ground: 'accent-grain', photo: 'none', copyAt: 'centre', urgency: 'none',
              offer: 'single', offerScale: 0.26, code: false, button: 'none',
              closing: 'none', tone: 'cream' },
      bar: BAR,
      badge: { ...BAR, ground: 'white', tone: 'ink', offerScale: 0.10 },
      strip: { ...BAR, ground: 'photo-bleed', tone: 'cream', closing: 'brand-strip' },
    },
  },
];

export const specById = (id: string) => SPECS.find(s => s.id === id);

export const outlookFor = (spec: TemplateSpec, format: string): Outlook =>
  spec.classes[classOf(format)] ?? spec.classes.bar ?? BAR;

/** The accent in play for a format: the class's own, or the template's. */
export const accentFor = (spec: TemplateSpec, format: string): string =>
  outlookFor(spec, format).accent ?? spec.accent;
