import dissections from '../campaign/dissections.json';

/** A campaign's design direction: the decisions that hold across every one of
 *  its surfaces, independent of any frame size.
 *
 *  Every dissected campaign already carries this. `ground`, `offerForm`,
 *  `accentBySurface`, `signatureDevice`, `imageryBySurface` and `ctaTreatment`
 *  are present on all sixteen, and `typeColour` on fifteen. Only
 *  `signatureDevice` was ever read: the campaign's own type colour, accent,
 *  accent budget, CTA treatment and per-format offer scale sat unused while the
 *  renderer picked those from a seeded table.
 *
 *  That is what this module exists for. When a reference carries no asset at a
 *  requested format -- the common case, since a board holds a hero and three
 *  social sizes and little else -- the format can still be built in THIS
 *  campaign's direction rather than falling through to a recipe belonging to
 *  nothing.
 *
 *  The values are authored prose as often as they are data: `typeColour` reads
 *  "#FFFFFF, with the 'U' in a second weight" on one campaign and "#FFFFFF" on
 *  another. So each field is read tolerantly, and a field that yields nothing
 *  usable is reported as unknown rather than guessed at.
 */
export type Direction = {
  campaign: string;
  fileKey: string;
  campaignType: string;
  /** Type colour across every surface, where the campaign states one. */
  typeColour: string | null;
  /** The accent hue and what carries it. `budget` is how many elements in a
   *  frame may take the accent; exceeding it is what makes a board shout. */
  accent: { hue: string | null; roles: string[]; budget: number | null };
  /** How the ground is handled on every surface, as the campaign states it. */
  ground: string | null;
  /** The offer lockup's own rules: how it is set, and how large relative to the
   *  frame, PER FORMAT. A campaign states its own offer scale for a hero and
   *  for each social size; borrowing a hero's cap height onto a banner is what
   *  made type that did not fit. */
  offer: {
    register: string | null;
    case: string | null;
    lines: number | null;
    /** Keyed as the dissection keys it: hero, paid-1x1, paid-4x5, paid-9x16,
     *  sometimes email-hero. */
    capByFormat: Record<string, number>;
  };
  ctaTreatment: string | null;
  device: { describedAs: string | null; appearsOn: string[]; absentFrom: string[] };
  /** Which fields were found and which the campaign does not state. A consumer
   *  must be able to tell "this campaign sets type in white" from "nobody
   *  recorded what colour the type is". */
  unknown: string[];
};

type RawDirection = Record<string, unknown>;
type Campaign = { campaign: string; fileKey: string; type: string; direction?: RawDirection };
const corpus = dissections as unknown as Campaign[];

/** First hex colour anywhere in a value, whether that value is a string, a list
 *  or an object of per-surface statements. Returns null rather than a guess. */
function hex(value: unknown): string | null {
  const text = typeof value === 'string' ? value
    : Array.isArray(value) ? value.join(' ')
    : value && typeof value === 'object' ? Object.values(value).map(v =>
        typeof v === 'string' ? v : Array.isArray(v) ? v.join(' ') : '').join(' ')
    : '';
  const m = text.match(/#[0-9A-Fa-f]{6}\b/);
  return m ? m[0].toUpperCase() : null;
}

/** A prose statement reduced to a sentence, for a note on the frame. */
function prose(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.filter(v => typeof v === 'string').join('; ') || null;
  if (value && typeof value === 'object') {
    const parts = Object.entries(value)
      .filter(([, v]) => typeof v === 'string')
      .map(([k, v]) => `${k}: ${v}`);
    return parts.length ? parts.join('; ') : null;
  }
  return null;
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string')
  : typeof value === 'string' ? [value] : [];

/** The direction of one dissected campaign, or null if it is not in the corpus. */
export function directionOf(fileKey: string): Direction | null {
  const c = corpus.find(x => x.fileKey === fileKey);
  if (!c) return null;
  const d = (c.direction ?? {}) as RawDirection;
  const unknown: string[] = [];

  const accentRaw = (d.accentBySurface ?? {}) as Record<string, unknown>;
  const accentHue = hex(accentRaw.allSurfaces ?? accentRaw);
  if (!accentHue) unknown.push('accent hue');

  const typeColour = hex(d.typeColour);
  if (!typeColour) unknown.push('type colour');

  const offerForm = (d.offerForm ?? {}) as Record<string, unknown>;
  const display = (offerForm.display ?? {}) as Record<string, unknown>;
  const capRaw = (display.capOverFrameHeight ?? {}) as Record<string, unknown>;
  const capByFormat: Record<string, number> = {};
  for (const [k, v] of Object.entries(capRaw))
    if (typeof v === 'number' && v > 0 && v <= 1) capByFormat[k] = v;
  if (!Object.keys(capByFormat).length) unknown.push('offer scale per format');

  const dev = (d.signatureDevice ?? {}) as Record<string, unknown>;

  const ground = prose(d.ground);
  if (!ground) unknown.push('ground treatment');

  return {
    campaign: c.campaign, fileKey: c.fileKey, campaignType: c.type,
    typeColour,
    accent: {
      hue: accentHue,
      roles: strings(accentRaw.roles),
      budget: typeof accentRaw.budget === 'number' ? accentRaw.budget : null,
    },
    ground,
    offer: {
      register: typeof offerForm.register === 'string' ? offerForm.register : null,
      case: typeof display.case === 'string' ? display.case : null,
      lines: typeof display.lines === 'number' ? display.lines : null,
      capByFormat,
    },
    ctaTreatment: prose(d.ctaTreatment),
    device: {
      describedAs: typeof dev.describedAs === 'string' ? dev.describedAs : null,
      appearsOn: strings(dev.appearsOn),
      absentFrom: strings(dev.absentFrom),
    },
    unknown,
  };
}

/** The dissection keys its per-format offer scale by its own short names, not by
 *  the asset types the renderer uses. Declared here rather than guessed by
 *  string similarity, so a new format is a line of data and not a surprise. */
const CAP_KEY: Record<string, string> = {
  'hero-desktop': 'hero',
  'hero-mobile': 'hero',
  'paid-social-1x1': 'paid-1x1',
  'paid-social-4x5': 'paid-4x5',
  'paid-social-9x16': 'paid-9x16',
  'email-hero': 'email-hero',
};

/** This campaign's own offer scale for a format, where it states one.
 *
 *  Returns null rather than substituting another format's: a hero sets its
 *  numeral at up to a third of the frame, and a banner that borrowed it would
 *  set type three times its own height. */
export function capHeightFor(direction: Direction, format: string): number | null {
  const key = CAP_KEY[format];
  return key ? direction.offer.capByFormat[key] ?? null : null;
}
