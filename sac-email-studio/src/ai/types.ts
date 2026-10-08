/** What the connector returns. Claims, not facts -- everything here has been
 *  through a model and is reconciled against the deterministic parser before
 *  the studio acts on any of it. */
import type { Angle } from '../model/copy';

export type AiSend = {
  id: string; label: string; angle: Angle; leadOn: string;
  uptoPercent: string; showStack: boolean; pursuit: string; because: string;
};

export type AiParse = {
  name: string; type: string; offer: string; percent: string; code: string;
  noCode: boolean; duration: string; pursuit: string;
  categories: string[]; phases: string[];
  concepts: { name: string; headline: string }[];
  sends: AiSend[];
};

export type Issue = {
  severity: 'high' | 'medium' | 'low';
  what: string; where: string; fix: string;
};

export type Verdict = {
  verdict: 'ship' | 'fix' | 'reject';
  reads: string; copySafe: boolean;
  contrast: 'good' | 'marginal' | 'poor';
  hierarchy: string; issues: Issue[];
};

export type Health = { claude: string | null; chrome: string | null };

/** One change to one element. Deliberately only what `Edits` can already
 *  express -- a proposal the studio cannot carry out is not a fix. */
export type Op = {
  id: string;
  move?: { dx: number; dy: number };
  size?: number;
  text?: string;
  why: string;
};

export type Fixes = {
  ops: Op[];
  /** What a move, a resize or a retype cannot answer, and what it would take.
   *  This is the honest half: most review notes are design changes. */
  cannotFix: { problem: string; needs: string }[];
  /** Operations naming an element that is not on the asset, dropped. */
  dropped: number;
  png: string;
  ms: number;
};
