/** Bump — cream and collage
 *
 *  One template, one file. The set keeps growing and a single file holding
 *  all of them is a merge conflict waiting to happen and a thing nobody can
 *  read. Everything here is a choice over the vocabulary in ../schema.ts;
 *  if a value is not in that vocabulary the registry refuses to start and
 *  says which field.
 */
import type { TemplateSpec } from '../schema';
import { BAR } from '../schema';

const spec: TemplateSpec = {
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
  };

export default spec;
