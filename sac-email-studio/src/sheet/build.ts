/** Brief × template → a sheet covering every asset type the template carries.
 *
 *  The split the whole studio rests on: the TEMPLATE decides the look, the
 *  BRIEF decides the content and the count. Picking SC26_0047 does not change
 *  how many emails a seven-send brief wants, and a brief naming nine
 *  categories gets nine CPLP tiles whichever board it is grounded in.
 *
 *  Scope expansion is what turns 16 formats into an asset list: emails go per
 *  send, CPLP tiles per category, paid social per named concept, and any
 *  format whose board measured phases goes once per phase. Everything else is
 *  a single asset.
 */
import { readBrief, type Brief } from '../model/brief';
import { readSends, type Send } from '../model/sections';
import { copyFor, copyFromAi } from '../model/copy';
import { templateById, type Template, type FormatSpec } from '../templates/registry';
import { photoFor, pursuitOf } from '../model/compose';
import { assetId, type Sheet, type SheetAsset, type Scope, type Copy } from './types';
import { EMPTY } from '../edit/store';
import type { AiParse, AiSend } from '../ai/types';

const PURSUIT_WORDS: [string, RegExp][] = [
  ['hike', /\bhiking\b|\bhike\b|\btrail\b/i], ['camp', /\bcamping\b|\bcamp\b/i],
  ['climb', /\bclimbing\b|\bclimb\b/i],
  ['water-swim', /\bfishing\b|\bswim\b|\bwater\b|\bpaddle\b/i],
  ['product-gear', /\bproduct\b|\bgear\b|\bapparel\b/i],
];

const sendPursuit = (s: Send, b: Brief) => {
  const hero = s.sections.find(x => x.kind === 'hero');
  const words = hero && hero.kind === 'hero' ? hero.design : '';
  return PURSUIT_WORDS.find(([, re]) => re.test(words))?.[0] ?? b.pursuit;
};

/** One asset's worth of scope. A format is expanded along exactly one of
 *  these axes, because expanding along two at once gives 7 sends x 9
 *  categories and nobody asked for 63 of anything. */
function scopesFor(f: FormatSpec, b: Brief, sends: Send[]): { scope: Scope; label: string }[] {
  const phases = f.phases.length ? f.phases : [undefined];

  if (/^email-/.test(f.format) && sends.length)
    return sends.map(s => ({ scope: { send: s.id }, label: `${s.id} ${s.label}` }));

  if (f.format === 'cplp-tile' && b.categories.length)
    return b.categories.map(c => ({ scope: { category: c }, label: c }));

  if (/^paid-social-/.test(f.format) && b.concepts.length > 1)
    return b.concepts.map(c => ({ scope: { concept: c.name }, label: c.name }));

  return phases.map(p => ({ scope: p ? { phase: p } : {}, label: p ?? 'All' }));
}

/** What this asset says. The brief supplies the numbers; the send's own angle
 *  supplies the rest where there is one. */
function copyFor_(f: FormatSpec, scope: Scope, b: Brief, sends: Send[],
                  aiById: Map<string, AiSend>): { copy: Copy; because: string } {
  const send = scope.send ? sends.find(s => s.id === scope.send) : undefined;
  const pct = b.percent || '20';
  const code = b.noCode ? '' : b.code;

  if (send) {
    const read = aiById.get(send.id);
    const c = read ? copyFromAi(read, b) : copyFor(send, b);
    const t = c.ticket;
    return {
      copy: {
        eyebrow: c.eyebrow, marquee: c.marquee, body: c.body, cta: c.cta,
        lead: t.kind === 'stacked' ? t.lead : t.lead,
        offer: t.kind === 'stacked' ? t.offer : t.offer,
        markdown: t.kind === 'stacked' ? t.markdown : undefined,
        qualifier: t.foot, code: code || undefined,
      },
      because: c.because,
    };
  }

  if (scope.category)
    return {
      copy: { eyebrow: 'SHOP', offer: scope.category, cta: 'Shop Now',
              qualifier: b.offer || `EXTRA ${pct}% OFF` },
      because: `the brief lists ${scope.category} among its CPLP tiles`,
    };

  if (scope.concept) {
    const con = b.concepts.find(x => x.name === scope.concept);
    return {
      copy: { eyebrow: scope.concept, lead: 'EXTRA', offer: `${pct}% OFF`,
              body: con?.headline, cta: 'Shop Now', qualifier: b.duration,
              marquee: b.duration, code: code || undefined },
      because: `the brief names this paid-social concept: ${con?.headline ?? scope.concept}`,
    };
  }

  const urgent = scope.phase && /ends/i.test(scope.phase);
  return {
    copy: {
      eyebrow: scope.phase ?? b.name, lead: 'EXTRA', offer: `${pct}% OFF`,
      cta: 'Shop Now', qualifier: b.noCode ? 'No code needed' : `Code ${b.code}`,
      marquee: urgent ? scope.phase!.toUpperCase() : (b.duration || b.name),
      code: code || undefined, body: b.offer,
    },
    because: scope.phase
      ? `the board publishes this format in a ${scope.phase} phase and the brief asks for it`
      : 'one of the standard deliverables, built for every campaign',
  };
}

/** Claude's reading, with the deterministic parse behind it.
 *
 *  The pattern parser is exact on anything with a shape and silent on anything
 *  phrased a way it has not seen. A real brief listed seven categories under
 *  'CPLP Text Links:' with a bracketed qualifier under each, and it returned
 *  none -- not wrongly, just blankly. That is the failure mode: not a bad
 *  answer, no answer, and a campaign of eighteen assets where there should
 *  have been forty.
 *
 *  So the model leads on everything that is written in prose -- what the sale
 *  is called, which categories, which sends, what each send is for -- and the
 *  parser leads on anything with a shape it can verify. Where only one of them
 *  found something, that one is used; where they disagree, the panel shows it
 *  and nobody is overruled quietly.
 */
function merge(code: Brief, ai?: AiParse): Brief {
  if (!ai) return code;
  const pick = <T,>(a: T, b: T, empty: (x: T) => boolean) => (empty(a) ? b : a);
  const blank = (x: string) => !x || !x.trim();
  const none = (x: unknown[]) => !x?.length;
  return {
    ...code,
    // Written in prose: the model leads.
    name: pick(ai.name, code.name, blank),
    categories: pick(ai.categories, code.categories, none),
    concepts: pick(ai.concepts, code.concepts, none),
    phases: pick(ai.phases, code.phases, none),
    offer: pick(ai.offer, code.offer, blank),
    pursuit: pick(ai.pursuit, code.pursuit, blank),
    // Shaped, and checkable: the parser leads, and the model fills a blank.
    percent: pick(code.percent, ai.percent, blank),
    code: pick(code.code, ai.code, blank),
    duration: pick(code.duration, ai.duration, blank),
    noCode: code.noCode || ai.noCode,
    type: code.type,
  };
}

export function buildSheet(briefText: string, templateId: string, name?: string,
                           html?: string, ai?: AiParse): Sheet {
  const t: Template | undefined = templateById(templateId);
  if (!t) throw new Error(`unknown template: ${templateId}`);
  const brief = merge(readBrief(html || briefText, '', briefText), ai);
  const parsed = readSends(briefText);
  // The model decides how many sends there are and what each is for; the
  // section stack still comes from the brief's own structure where it has one,
  // because that is a list of parts, not a reading of intent.
  const sends: Send[] = ai?.sends?.length
    ? ai.sends.map(a => parsed.find(x => x.id === a.id)
        ?? { id: a.id, date: '', label: a.label, tb: '', sections: [] })
    : parsed;
  const aiById = new Map((ai?.sends ?? []).map(a => [a.id, a]));

  // A real brief numbered two different sends E3 (10/4 Ends Tmr and 10/5 Ends
  // Tdy). Asset ids are derived from the scope, so a typo like that collides
  // two deliverables onto one id -- which React drops one of, and which would
  // land two Figma frames on the same stamp. The ids are made unique and the
  // card says why, rather than one of the two quietly disappearing.
  const twice = new Set(sends.map(s => s.id)
    .filter((id, i, all) => all.indexOf(id) !== i));
  const used = new Set<string>();

  const assets: SheetAsset[] = [];
  for (const f of t.formats) {
    const scopes = scopesFor(f, brief, sends);
    scopes.forEach((s, i) => {
      const { copy, because: why } = copyFor_(f, s.scope, brief, sends, aiById);
      const because = s.scope.send && twice.has(s.scope.send)
        ? `${why} (the brief gives this number to more than one send)`
        : why;
      const send = s.scope.send ? sends.find(x => x.id === s.scope.send) : undefined;
      // The model reads the imagery direction per send; the keyword scan is
      // the fallback for a brief it did not see.
      const pursuit = send
        ? (aiById.get(send.id)?.pursuit || sendPursuit(send, brief))
        : brief.pursuit;
      // A CPLP tile's picture IS its category, so it keeps the one the board
      // published; everything else spreads across the cluster by index.
      const photo = f.format === 'cplp-tile'
        ? undefined
        : photoFor(pursuit, i).id;
      let id = assetId(f.format, s.scope, 'base');
      let note = '';
      if (used.has(id)) {
        let n = 2;
        while (used.has(`${id}-${n}`)) n++;
        note = ` — the brief numbers more than one send ${s.scope.send}, `
             + `so this one is kept apart as ${id}-${n}`;
        id = `${id}-${n}`;
      }
      used.add(id);

      assets.push({
        id,
        format: f.format, size: f.size, scope: s.scope, label: s.label,
        variant: 'base', copy, media: photo ? { photo } : {},
        sections: f.format === 'email-body' ? send?.sections : undefined,
        because: because + note,
      });
    });
  }

  const now = new Date().toISOString();
  return {
    v: 1, id: `s${Date.now().toString(36)}`, createdAt: now, updatedAt: now,
    name: name || brief.name || 'Untitled campaign',
    brief: { text: briefText, html, ai }, templateId: t.id, assets, edits: EMPTY,
  };
}

export { pursuitOf };
