/** The BuildSheet: every decision about one campaign, in one document.
 *
 *  The renderer, the PNG exporter and the Figma plugin all read this and none
 *  of them decides anything. That is the whole point -- two renderers that
 *  each make their own choices drift, and this repo already documents what
 *  that cost once. They cannot drift if neither is choosing.
 *
 *  It is also what a session saves, what Claude writes over MCP, and what gets
 *  stamped into the Figma document on export so a board can say where it came
 *  from.
 */
import type { Section } from '../model/sections';
import type { Edits } from '../edit/store';
import type { AiParse } from '../ai/types';

export type Scope = {
  topic?: string;     // exact offer/title for this requested instance
  send?: string;      // 'E1'
  category?: string;  // "Men's Apparel"
  concept?: string;   // "Summer's Last Call"
  phase?: string;     // 'Launch' | 'Ends Today'
  instance?: number;  // manual second/third copy of a one-off format
};

/** The named runs of type an asset can carry. A template says which of these
 *  its copy block actually uses; the brief says what they read. */
export type Copy = {
  title?: string;         // named campaign, separate from the offer or phase
  dates?: string;         // exact date range, for formats with room to show it
  subject?: string;
  preview?: string;
  eyebrow?: string;
  lead?: string;        // 'EXTRA' -- the word above the number
  offer?: string;       // '20% OFF'
  markdown?: string;    // 'UP TO 60% OFF' on a stacked lockup
  qualifier?: string;   // 'on 3+ items, no code'
  code?: string;
  cta?: string;
  /** A second button's words, where a design has two side by side (an LP hero). */
  cta2?: string;
  body?: string;
  marquee?: string;
  /** A send's phase as a short urgency line: 'ENDS TODAY', 'ENDS TOMORROW',
   *  else the campaign's duration ('4 DAYS ONLY'). */
  urgency?: string;
  /** The brief itself writes this send's body copy (not the offer line
   *  stood in for it). */
  bodyStated?: boolean;
};

export type SheetAsset = {
  /** Stable and derived, never random: re-building the same sheet reproduces
   *  the same ids, which is what lets a Figma frame stay matched to its asset
   *  after someone renames it. */
  id: string;
  format: string;
  /** A brief-requested type absent from the chosen board's format registry. */
  custom?: true;
  size: [number, number];
  scope: Scope;
  label: string;
  variant: string;              // the chosen design ('base' when the format has one)
  copy: Copy;
  media: { photo?: string; brands?: string[] };
  /** Only email-body carries these; everything else is a single composition. */
  sections?: Section[];
  /** An email built of its template's sections (Named Sale), top to bottom;
   *  unset, it's its design's own. */
  parts?: EmailPart[];
  /** What in the brief decided this, in words. */
  because: string;
};

/** One of an email's sections: a design's section (its index in designs.ts).
 *  Key '' is the email's own design's section, edited under the email's own
 *  id; any other key gives it ids of its own (a section from another design,
 *  or a second copy), so its edits are its own. Off: hidden, kept with its edits. */
export type EmailPart = { design: string; section: number; key: string; off?: true;
  /** Its title bar's words from the brief (a section's header), over the board's. */
  heading?: string };

export type Sheet = {
  v: 10;
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  /** The brief as it was given, and as it was read.
   *
   *  `html` is kept because brief.ts reads an author's own bold labels in
   *  preference to any pattern, and a paste that keeps its markup has already
   *  said which line is a label. `ai` is Claude's reading, kept so that
   *  switching template does not mean paying for the parse again. */
  brief: { text: string; html?: string; ai?: AiParse };
  templateId: string;
  /** What to build, when it differs from what the brief asked for.
   *
   *  A brief states its deliverables and the studio builds those. A designer
   *  then wants a second social concept, or three emails where the brief named
   *  one, and that is an ordinary request rather than a reason to edit the
   *  brief. Absent means 'whatever the brief asked for'. */
  plan?: { formats?: string[]; sends?: number; concepts?: number;
           /** Manual adds/removals by deliverable, independent of the board. */
           quantities?: Record<string, number>;
           customSizes?: Record<string, [number, number]>;
           /** Phases the designer set by hand, overriding the brief's. */
           phases?: string[] };
  /** Assets the designer confirmed in Build, each with what it
   *  was confirmed as -- a change since then asks for it again. */
  confirmed?: Record<string, string>;
  /** The brief's own files in the media library, by id: what its Wrike attachments, zips,
   *  dropped files and catalogue SKUs added. The studio feeds them into the slots (edit/feed.ts). */
  media?: string[];
  /** The campaign's render plan (src/sheet/plan.ts): what each asset is drawn with, slot by slot. */
  renderPlan?: RenderPlan;
  assets: SheetAsset[];
  edits: Edits;
};

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** `email-hero/e1/base`, `hero-desktop/all/ends-today/base`.
 *  A segment that would be empty is dropped rather than left as '//' -- the
 *  id ends up in Figma as the frame's identity and in filenames on export. */
export const assetId = (format: string, scope: Scope, variant: string) =>
  [format,
   scope.send ?? scope.category ?? scope.concept ?? scope.topic ?? 'all',
   scope.phase,
   scope.instance ? `v${scope.instance}` : undefined,
   variant]
    .filter((x): x is string => !!x && !!slug(x))
    .map(slug)
    .join('/');

/** What one of the brief's files is, as Claude read it (server/understand.ts). */
export type FileKind = 'lifestyle' | 'product' | 'logo' | 'finished' | 'reference' | 'texture';
export type FileRead = { id: string; kind: FileKind; product?: string; variant?: string; tone?: 'white' | 'black' | 'colour';
  bakedText?: boolean; orientation?: 'portrait' | 'landscape' | 'square'; about?: string };

/** A campaign's render plan: for each asset, its design (or layout) and every slot's content --
 *  a picture (a library file's id) or words (the brief's own) -- by slot id under the asset.
 *  Drawn at render time (edit/feed.ts): a hand edit wins, a reset returns to the plan. */
export type RenderPlan = {
  by: 'claude' | 'rules'; at: string;
  /** The brand: its name set as a wordmark where the brief sent no logo file. */
  brand?: string;
  files: Record<string, FileRead>;
  assets: Record<string, { design?: string; pictures: Record<string, string>; texts: Record<string, string>; why?: string;
    /** A product shot's clear band in its slot (top, bottom, as fractions): below the copy over it, above its button. */
    clear?: Record<string, [number, number]>;
    /** Product slots the plan gave nothing: left empty, never the board's own products (another brand's). */
    empty?: string[] }>;
  warnings: string[]; questions: string[];
  /** The designer has looked it over (the Plan screen folds away). */
  reviewed?: boolean;
};
