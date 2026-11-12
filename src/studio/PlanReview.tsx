/** The Plan screen: the campaign's render plan (src/sheet/plan.ts) for the designer to look over
 *  before building -- each asset's design, every slot's picture and words, Claude's reasons, what
 *  the check refused and what the brief leaves open. Anything can be changed here: a design, a
 *  picture (from the brief's files of a fitting kind), words; a file's kind can be corrected (kept
 *  for next time). Re-plan asks Claude again. */
import { useState } from 'react';
import type { FileRead, RenderPlan, Sheet } from '../sheet/types';
import type { UserMedia } from '../model/userMedia';
import { planOptions, planOptionOf } from '../render/templates/cdp-campaigns/slots';
import { fits, fromBrief } from '../sheet/plan';
import { planCampaign } from '../sheet/planCampaign';
import { setFileKind } from '../ai/client';
import { readCdpBrief } from '../model/cdpBrief';
import { PAID_SIZES, paidRoot } from '../render/templates/cdp-campaigns/cplpIds';

const KINDS: FileRead['kind'][] = ['lifestyle', 'product', 'logo', 'texture', 'finished', 'reference'];
const nice = (slot: string) => slot.replace(/\/photo(-\d+)?$/, '').replace(/[/-]+/g, ' ').trim() || 'photo';

export function PlanReview({ sheet, setSheet, library }: {
  sheet: Sheet; setSheet: (f: (s: Sheet | null) => Sheet | null) => void; library: UserMedia[];
}) {
  const plan = sheet.renderPlan;
  const [open, setOpen] = useState(!plan?.reviewed);
  const [busy, setBusy] = useState(''), [problem, setProblem] = useState('');
  if (!plan) return null;
  const brand = readCdpBrief(sheet.brief.text, sheet.name).brand;
  const fileOf = (id?: string) => id ? library.find(m => m.id === id) : undefined;
  // A design change: the asset's, or -- a paid size -- its whole set's (one ad in three sizes).
  const sameDesign = (a: { id: string; format: string }, x: { id: string; format: string }) => x.id === a.id
    || (PAID_SIZES.has(a.format) && PAID_SIZES.has(x.format) && paidRoot(x.id) === paidRoot(a.id));
  const put = (f: (p: RenderPlan) => RenderPlan, variant?: [string, string]) => setSheet(s => {
    if (!s?.renderPlan) return s;
    const of = variant && s.assets.find(a => a.id === variant[0]);
    return { ...s, updatedAt: new Date().toISOString(), renderPlan: f(s.renderPlan),
      assets: of ? s.assets.map(a => sameDesign(of, a) ? { ...a, variant: variant![1], parts: undefined } : a) : s.assets };
  });
  const setSlot = (asset: string, part: 'pictures' | 'texts', slot: string, value: string) => put(p => {
    const a = p.assets[asset] ?? { pictures: {}, texts: {} }, next = { ...a[part] };
    if (value) next[slot] = value; else delete next[slot];
    return { ...p, assets: { ...p.assets, [asset]: { ...a, [part]: next } } };
  });
  const replan = async () => {
    setBusy('Planning…'); setProblem('');
    try { const next = await planCampaign(sheet, library, setBusy); setSheet(() => ({ ...next, updatedAt: new Date().toISOString() })); }
    catch (e) { setProblem(e instanceof Error ? e.message : String(e)); }
    setBusy('');
  };
  const files = (sheet.media ?? []).map(id => ({ m: fileOf(id), read: plan.files[id] })).filter(x => x.m);

  return <section className="st-planrev">
    <header>
      <div><b>Render plan</b>
        <span className="st-quiet">{plan.by === 'claude' ? 'Planned by Claude' : 'Planned by rules'} · {Object.keys(plan.assets).length} assets
          {plan.warnings.length ? ` · ${plan.warnings.length} warnings` : ''}{plan.questions.length ? ` · ${plan.questions.length} questions` : ''}</span></div>
      <button className="st-ghost" disabled={!!busy} onClick={replan}>{busy || 'Re-plan'}</button>
      <button className="st-ghost" onClick={() => setOpen(o => !o)}>{open ? 'Hide' : 'Show'}</button>
      {!plan.reviewed && <button className="st-primary" onClick={() => { put(p => ({ ...p, reviewed: true })); setOpen(false); }}>Looks right</button>}
    </header>
    {problem && <p className="st-note">{problem}</p>}
    {open && <>
      {(plan.warnings.length > 0 || plan.questions.length > 0) && <div className="st-planrev-notes">
        {plan.warnings.length > 0 && <details open><summary>Warnings ({plan.warnings.length})</summary><ul>{plan.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></details>}
        {plan.questions.length > 0 && <details><summary>Open in the brief ({plan.questions.length})</summary><ul>{plan.questions.map((q, i) => <li key={i}>{q}</li>)}</ul></details>}
      </div>}
      <details className="st-planrev-files"><summary>The brief's files ({files.length})</summary>
        <div className="st-planrev-grid">{files.map(({ m, read }) => <figure key={m!.id}>
          <img src={m!.file} alt="" loading="lazy" />
          <figcaption title={read?.about}>{m!.name.slice(0, 40)}</figcaption>
          <select value={read?.kind ?? ''} onChange={e => {
            const kind = e.target.value as FileRead['kind'];
            void setFileKind(m!.file, kind);
            put(p => ({ ...p, files: { ...p.files, [m!.id]: { ...(p.files[m!.id] ?? { id: m!.id }), kind } } }));
          }}>{!read && <option value="">not read</option>}{KINDS.map(k => <option key={k} value={k}>{k}</option>)}</select>
        </figure>)}</div>
      </details>
      <div className="st-planrev-assets">{sheet.assets.map(a => {
        const p = plan.assets[a.id] ?? { pictures: {}, texts: {} }, option = planOptionOf(a.format, p.design ?? a.variant);
        // The paid set's 4x5 and 9x16 are the 1x1's ad at another size: planned and changed there.
        const lead = PAID_SIZES.has(a.format) && a.format !== 'paid-social-1x1'
          && sheet.assets.find(x => x.format === 'paid-social-1x1' && paidRoot(x.id) === paidRoot(a.id));
        if (lead) return <article key={a.id}><h4>{a.label} <span className="st-quiet">{a.format}</span></h4>
          <p className="st-quiet">The paid social ad at {a.size.join(' x ')}: the same design, pictures and words as the 1x1 above.</p></article>;
        return <article key={a.id}>
          <h4>{a.label} <span className="st-quiet">{a.format}</span></h4>
          <select value={option?.id} onChange={e => put(pl => ({ ...pl, assets: { ...pl.assets, [a.id]: { ...p, design: e.target.value } } }), [a.id, e.target.value])}>
            {planOptions(a.format).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
          {p.why && <p className="st-quiet">{p.why}</p>}
          {option?.slots.filter(s => s.kind !== 'text').map(s => {
            const chosen = fileOf(p.pictures[s.id]);
            const offered = files.filter(({ read }) => read && fits(s.wants, read.kind) && read.kind !== 'finished' && read.kind !== 'reference');
            return <div key={s.id} className="st-planrev-slot">
              {chosen ? <img src={chosen.file} alt="" loading="lazy" /> : <span className="st-planrev-none" />}
              <label>{s.section ? `${s.section} · ` : ''}{nice(s.id)} <span className="st-quiet">({s.wants})</span>
                <select value={p.pictures[s.id] ?? ''} onChange={e => setSlot(a.id, 'pictures', s.id, e.target.value)}>
                  <option value="">The design's own</option>
                  {offered.map(({ m, read }) => <option key={m!.id} value={m!.id}>{m!.name.slice(0, 40)} — {read!.kind}{read!.product ? `, ${read!.product}` : ''}</option>)}
                </select></label>
            </div>;
          })}
          {option?.slots.filter(s => s.kind === 'text').map(s => {
            const v = p.texts[s.id] ?? '', off = v && !fromBrief(v, sheet.brief.text, s, brand);
            return <label key={s.id} className={'st-planrev-text' + (off ? ' is-off' : '')}>
              <span>{s.section ? `${s.section} · ` : ''}{s.role}{off ? ' — not in the brief' : ''}</span>
              <input value={v} placeholder={s.words ?? ''} onChange={e => setSlot(a.id, 'texts', s.id, e.target.value)} />
            </label>;
          })}
        </article>;
      })}</div>
    </>}
  </section>;
}
