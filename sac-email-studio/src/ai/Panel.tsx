/** The connector, as a designer sees it.
 *
 *  Two buttons and no settings. Reading the brief puts Claude's reading
 *  beside the parser's so the disagreements are visible; judging an asset
 *  photographs it and shows the verdict next to the photograph, so there is
 *  no taking the model's word for what it saw.
 */
import { useEffect, useState } from 'react';
import { health, readBriefWithAi, judge } from './client';
import { reconcile, type Report, type Check } from './reconcile';
import type { AiParse, Health, Verdict } from './types';
import type { SheetAsset } from '../sheet/types';

const MARK: Record<Check['state'], string> = {
  agree: '=', differ: '≠', 'only-code': '–', 'only-claude': '+',
};

export function BriefPanel({ text }: { text: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [parse, setParse] = useState<AiParse | null>(null);
  const [ms, setMs] = useState(0);

  const run = async () => {
    setBusy(true); setErr(''); setReport(null);
    try {
      const r = await readBriefWithAi(text);
      setParse(r.parse); setMs(r.ms); setReport(reconcile(r.parse, text));
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };

  return (
    <>
      <button onClick={run} disabled={busy}>
        {busy ? 'Claude is reading the brief…' : 'Read this brief with Claude'}
      </button>
      {busy && <p className="muted">About half a minute. No key needed — it uses your Claude Code login.</p>}
      {err && <p className="aierr">{err}</p>}

      {report && (
        <>
          <h4>Sends</h4>
          <ul>
            <li>brief declares <b>{report.sends.declared}</b></li>
            <li>parser found <b>{report.sends.code}</b>
                {report.sends.missing.length > 0 && <> — missing {report.sends.missing.join(', ')}</>}</li>
            <li>Claude found <b>{report.sends.claude}</b></li>
          </ul>

          <h4>{report.agree} agree · {report.differ} to look at</h4>
          <table className="recon">
            <tbody>
              {report.checks.map(c => (
                <tr key={c.field} className={c.state}>
                  <th title={c.note}>{c.field}</th>
                  <td>{c.code}</td>
                  <td className="m">{MARK[c.state]}</td>
                  <td>{c.claude}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Left is the parser, right is Claude. Rows marked ≠ are where they
            read the brief differently — neither is overruled automatically.</p>

          {parse && (
            <>
              <h4>What Claude read into each send</h4>
              <ul className="because">
                {parse.sends.map(s => (
                  <li key={s.id}>
                    <b>{s.id} {s.angle}</b>
                    {s.leadOn && <> — lead on {s.leadOn}{s.uptoPercent && ` at up to ${s.uptoPercent}%`}</>}
                    {s.showStack && <> · stacked lockup</>}
                    <i>{s.because}</i>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="muted">{(ms / 1000).toFixed(1)}s</p>
        </>
      )}
    </>
  );
}

export function JudgePanel({ asset, templateId }: { asset: SheetAsset; templateId: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [out, setOut] = useState<{ verdict: Verdict; png: string; ms: number } | null>(null);

  useEffect(() => { setOut(null); setErr(''); }, [asset.id]);

  const run = async () => {
    setBusy(true); setErr(''); setOut(null);
    try { setOut(await judge(asset, templateId)); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };

  return (
    <>
      <button onClick={run} disabled={busy}>
        {busy ? 'Shooting and judging…' : `Judge ${asset.label}`}
      </button>
      {busy && <p className="muted">Chrome renders it at {asset.size[0]}×{asset.size[1]}, then Claude looks at the PNG.</p>}
      {err && <p className="aierr">{err}</p>}

      {out && (
        <>
          <p className={'verdict ' + out.verdict.verdict}>{out.verdict.verdict}</p>
          <p className="reads">{out.verdict.reads}</p>
          <ul>
            <li>copy clear of the subject — <b>{out.verdict.copySafe ? 'yes' : 'no'}</b></li>
            <li>contrast — <b>{out.verdict.contrast}</b></li>
            <li>reading order — {out.verdict.hierarchy}</li>
          </ul>
          {out.verdict.issues.length > 0 && <h4>{out.verdict.issues.length} issue(s)</h4>}
          <ul className="issues">
            {out.verdict.issues.map((i, n) => (
              <li key={n} className={i.severity}>
                <b>{i.where}</b> {i.what}
                <i>{i.fix}</i>
              </li>
            ))}
          </ul>
          <h4>What it looked at</h4>
          <a href={out.png} target="_blank" rel="noreferrer">
            <img className="shotpeek" src={out.png} alt="the screenshot Claude judged" />
          </a>
          <p className="muted">{(out.ms / 1000).toFixed(1)}s</p>
        </>
      )}
    </>
  );
}

/** Says plainly when the connector is not there, rather than letting the
 *  buttons fail one at a time. */
export function AiHealth() {
  const [h, setH] = useState<Health | null>(null);
  useEffect(() => { health().then(setH); }, []);
  if (!h) return null;
  if (h.claude && h.chrome) return <p className="muted">Claude {h.claude.split(' ')[0]} · Chrome found</p>;
  return (
    <p className="aierr">
      {!h.claude && <>No connector. Run <code>npm run ai</code> in this folder.<br /></>}
      {h.claude && !h.chrome && <>Claude is here but there is no Chrome to render with, so judging is off.</>}
    </p>
  );
}
