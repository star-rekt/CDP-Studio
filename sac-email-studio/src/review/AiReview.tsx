/** "Review with AI": a floating button that has Claude look at the asset on
 *  screen (the studio's judge, server/rules.md) and shows what it found --
 *  a verdict and the issues, nothing to talk back to. One result per asset,
 *  kept while the window is open; asking again looks again. */
import { useState } from 'react';
import { review } from '../ai/client';
import { saveSession } from '../session/store';
import type { Verdict } from '../ai/types';
import type { Sheet, SheetAsset } from '../sheet/types';

const SAYS = { ship: 'Good to go', fix: 'Needs fixes', reject: 'Needs rework' } as const;

/** Where an issue is, in words: a layer's id ("marquee/1", "ticket/mark") read as its name. */
const place = (where: string) => where.split(/,\s*/).map(w => /^[a-z][\w-]*(\/[\w-]+)+$/i.test(w)
  ? w.split('/')[0].replace(/-/g, ' ').replace(/^./, c => c.toUpperCase()) : w)
  .filter((w, i, all) => all.indexOf(w) === i).join(', ');

type Result = { state: 'running' } | { state: 'done'; verdict: Verdict } | { state: 'failed'; error: string };

export function AiReview({ sheet, asset }: { sheet: Sheet; asset: SheetAsset }) {
  const [results, setResults] = useState<Record<string, Result>>({});
  const [open, setOpen] = useState(false);
  const r = results[asset.id];
  const run = async () => {
    setOpen(true);
    setResults(m => ({ ...m, [asset.id]: { state: 'running' } }));
    try {
      // The judge renders the saved campaign, so it sees what's on screen.
      await saveSession({ ...sheet, updatedAt: new Date().toISOString() });
      const out = await review(asset, sheet.id, true);
      setResults(m => ({ ...m, [asset.id]: out.verdict ? { state: 'done', verdict: out.verdict }
        : { state: 'failed', error: 'No verdict came back.' } }));
    } catch (e) {
      setResults(m => ({ ...m, [asset.id]: { state: 'failed', error: e instanceof Error ? e.message : String(e) } }));
    }
  };

  return <div className="rv-ai">
    {open && r && <section className="rv-ai-card" aria-live="polite">
      <header>
        <b>Review with AI</b>
        <button className="rv-link" onClick={() => setOpen(false)} aria-label="Close">×</button>
      </header>
      {r.state === 'running' && <p className="rv-quiet">Looking at {asset.label}… about half a minute.</p>}
      {r.state === 'failed' && <p className="rv-ai-err">{r.error}</p>}
      {r.state === 'done' && <>
        <p className={`rv-ai-verdict is-${r.verdict.verdict}`}>{SAYS[r.verdict.verdict]}</p>
        {r.verdict.reads && <p className="rv-ai-reads">{r.verdict.reads}</p>}
        {r.verdict.issues.length > 0 ? <ol className="rv-ai-issues">
          {r.verdict.issues.map((i, n) => <li key={n} className={`is-${i.severity}`}>
            <b>{place(i.where)}</b> {i.what}{i.fix && <span>{i.fix}</span>}
          </li>)}
        </ol> : <p className="rv-quiet">No issues found.</p>}
        <button className="rv-link" onClick={run}>Look again</button>
      </>}
    </section>}
    <button className="rv-ai-fab" onClick={() => r?.state === 'done' && !open ? setOpen(true) : run()}
      disabled={r?.state === 'running'}>
      {r?.state === 'running' ? 'Reviewing…' : r?.state === 'done' && !open ? `AI: ${SAYS[r.verdict.verdict]}` : 'Review with AI'}
    </button>
  </div>;
}
