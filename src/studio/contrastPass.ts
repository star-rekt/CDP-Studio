/** The colour check, in the background (the user, 2026-12-10: "automatic switching should happen at first pass, dont
 *  need a new button or thing for user to do"). Each asset is measured by the server (server/contrast.ts) as it was
 *  saved; a line of campaign copy that can't be read where the template's own text colours, black or white could gets
 *  the colour that reads -- an ordinary colour edit, so the swatches (or × for the template's own) undo it.
 *
 *  - When: whenever what an asset looks like could have changed -- after Create, a design switch, a section restyled or
 *    added, a picture swapped or cropped -- and once for a campaign made before the check existed. Each asset's picture
 *    of itself (`sigOf`, without any colour edit) is kept in the campaign (`contrastSeen`); the check runs for the assets
 *    whose picture differs, a few seconds after the changes stop, and never over its own colour edits.
 *  - Only campaign copy: Backcountry's own nav, footer and notes (an email's, the store page's) are never touched.
 *  - Never over a colour picked by hand: the colours the check wrote are kept (`contrastAuto`); a line whose colour is
 *    no longer that one (changed, or undone with ×) is the designer's now, and left alone for good.
 *  - Words shared by several assets (the paid sizes' one set, a Card Hero's desktop and mobile) switch only when every
 *    one of them says so, to the same colour: a re-run measures all that draw them (`contrastDrawers`). */
import { useEffect, useMemo, useRef } from 'react';
import type { Sheet, SheetAsset } from '../sheet/types';
import { DESIGNS } from '../render/templates/cdp-campaigns/designs';
import { cdpOwnParts, cdpSections } from '../render/templates/cdp-campaigns/sections';
import { cplpPage } from '../render/templates/cdp-campaigns/cplpPage';
import { saveSession } from '../session/store';

type Verdict = { switch: boolean; to: string; stuck?: boolean; held?: number; scrim?: { color: string; alpha: number }; unscrim?: boolean; options?: Record<string, number | null> };
const CHROME = new Set(['nav', 'footer', 'notes']);

/** The asset's lines that are Backcountry's, not the campaign's: what the check leaves alone. */
export function chromeIds(a: SheetAsset): string[] {
  const out: string[] = [];
  const of = (prefix: string, design: string, only?: number) => cdpSections(design).forEach((s, i) => {
    if ((only === undefined || only === i) && CHROME.has(s.kind)) for (const t of s.texts ?? []) out.push(`${prefix}/${t.field}`);
  });
  if (a.format === 'email-body') {
    // (Its notes -- subject line, preview -- are the base design's, outside its parts.)
    if (a.variant !== 'base') of(a.id, a.variant);
    for (const p of a.parts ?? cdpOwnParts(a.variant)) of(p.key ? `${a.id}~${p.key}` : a.id, p.design, p.section);
  } else if (/^(plp-card|lp)-/.test(a.format)) {
    // (The design as the fill and the page pick it: the variant, else design 2 for an LP desktop, else the first.)
    const list = DESIGNS.filter(d => d.format === a.format), base = a.variant.replace(/~flip$/, '');
    const d = list.find(x => x.id === base) ?? (a.format === 'lp-desktop' ? list.find(x => x.id === 'design-2') : undefined) ?? list[0];
    if (d) of(a.id, `asset:${a.format}:${d.id}`);
  }
  for (const t of cplpPage(a.format)?.texts ?? []) if (CHROME.has(t.kind)) out.push(`${a.id}/${t.field}`);
  return out;
}

const own = (assetId: string, id: string) => id.startsWith(`${assetId}/`) || id.startsWith(`${assetId}~`);

const hash = (t: string) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
/** What an asset looks like, but for its colours, and its words and their places (typing and dragging go on without end,
 *  and the pictures behind them stay): the asset itself (design, sections), the picture edits that are its own or nobody's
 *  (the store page's `cplp/...`), the campaign's layout (a restyle, a section added). */
export function sigsOf(s: Sheet): Record<string, string> {
  const ids = s.assets.map(a => a.id), mine = (k: string) => ids.some(i => k === i || own(i, k));
  const { pic, gif, graphics, customBackground, off } = s.edits, groups = { pic, gif, graphics, customBackground, off };
  const shared = hash(JSON.stringify([s.layout, ...Object.entries(groups).map(([n, g]) => [n, Object.entries(g ?? {}).filter(([k]) => !mine(k))])]));
  const out: Record<string, string> = {};
  for (const a of s.assets) out[a.id] = hash(JSON.stringify([a, shared, Object.entries(groups).map(([n, g]) => [n, Object.entries(g ?? {}).filter(([k]) => own(a.id, k) || k === a.id)])]));
  return out;
}

/** One run's verdicts into the campaign: each asset's own lines now; the shared lines (drawn by several assets) once
 *  every vote agrees. Lines with a colour picked by hand are left alone; the colours written are noted. */
export function applyVerdicts(s: Sheet, votes: Record<string, Record<string, Verdict>>, seen: Record<string, string>): Sheet {
  const paint = { ...s.edits.paint }, auto = { ...(s.contrastAuto ?? {}) }, drawers = { ...(s.contrastDrawers ?? {}) };
  // (Free: nothing there and nothing written before. Ours: still what was written. Else the designer's, for good.)
  const ours = (key: string, cur: string | undefined) => {
    const rec = auto[key];
    if (rec === undefined) return cur ? 'hand' : 'free';
    if (rec !== '' && cur === rec) return 'ours';
    auto[key] = ''; return 'hand';
  };
  const put = (id: string, v: Verdict) => {
    const fg = ours(id, paint[id]?.fg), bg = ours(`${id}|bg`, paint[id]?.bg);
    if (v.scrim) {
      // (A panel only behind words whose colour is the check's to set, over a fill that's its own or none.)
      if (fg === 'hand' || bg === 'hand') return;
      const c = v.scrim.color === '#FFFFFF' ? '255,255,255' : '0,0,0', css = `rgba(${c},${v.scrim.alpha})`;
      paint[id] = { ...paint[id], fg: v.to, bg: css }; auto[id] = v.to; auto[`${id}|bg`] = css; return;
    }
    // (The words' own colour reads now: a panel the check made earlier comes off.)
    if (bg === 'ours' && (v.switch || v.unscrim)) { const { bg: _b, ...rest } = paint[id]; paint[id] = rest; delete auto[`${id}|bg`]; }
    if (v.switch && fg !== 'hand' && paint[id]?.fg !== v.to) { paint[id] = { ...paint[id], fg: v.to }; auto[id] = v.to; }
  };
  // Words shared by several assets: one colour and one panel for all, settled on what every one of them needs.
  const shared: Record<string, Verdict[]> = {};
  for (const [assetId, lines] of Object.entries(votes)) for (const [id, v] of Object.entries(lines)) {
    if (own(assetId, id)) { if (v.switch || v.unscrim) put(id, v); continue; }
    drawers[id] = [...new Set([...(drawers[id] ?? []), assetId])];
    (shared[id] ??= []).push(v);
  }
  for (const [id, vs] of Object.entries(shared)) {
    if (!vs.some(v => v.switch)) continue;
    const plain = vs.every(v => v.switch && !v.scrim && v.to === vs[0].to);
    if (plain) { put(id, vs[0]); continue; }
    if (!vs.every(v => v.options)) continue;
    // (Light words on black, dark on white: the least panel every asset's picture asks of that pair.)
    const need = (c: string) => vs.some(v => v.options![c] == null) ? null : Math.max(...vs.map(v => v.options![c]!));
    const bk = need('#000000'), wh = need('#FFFFFF');
    if (bk === null && wh === null) continue;
    const useBlack = bk !== null && (wh === null || bk <= wh), alpha = (useBlack ? bk : wh)!;
    put(id, { switch: true, to: useBlack ? '#FFFFFF' : '#121212', ...(alpha > 0 ? { scrim: { color: useBlack ? '#000000' : '#FFFFFF', alpha } } : {}) });
  }
  const { contrastPending: _p, contrastVotes: _v, ...rest } = s;
  return { ...rest, edits: { ...s.edits, paint }, contrastAuto: auto, contrastDrawers: drawers, contrastSeen: { ...(s.contrastSeen ?? {}), ...seen } };
}

/** Runs the check for the assets that changed (or never had it), while the campaign is open. */
export function useContrastPass(sheet: Sheet | null, setSheet: (f: (s: Sheet | null) => Sheet | null) => void) {
  const running = useRef<string | null>(null), tried = useRef(new Set<string>()), latest = useRef(sheet);
  latest.current = sheet;
  const on = !!sheet && !sheet.base && sheet.templateId === 'cdp_campaigns';
  const sigs = useMemo(() => on && sheet ? sigsOf(sheet) : {}, [sheet?.id, sheet?.assets, sheet?.edits.pic, sheet?.edits.gif, sheet?.edits.graphics,
    sheet?.edits.customBackground, sheet?.edits.off, sheet?.layout]); // eslint-disable-line react-hooks/exhaustive-deps
  const stale = on && sheet ? sheet.assets.filter(a => (sheet.contrastSeen ?? {})[a.id] !== sigs[a.id] && !tried.current.has(`${sheet.id}|${a.id}|${sigs[a.id]}`)).map(a => a.id) : [];
  const key = stale.join('|');
  useEffect(() => {
    // (Another campaign opened: the one before stops where it is; it starts again when it is opened.)
    if (running.current && running.current !== sheet?.id) running.current = null;
    if (!on || !sheet || !stale.length || running.current === sheet.id) return;
    const id = sheet.id;
    const timer = setTimeout(() => {
      if (running.current === id || !latest.current || latest.current.id !== id) return;
      running.current = id;
      void (async () => {
        const start = latest.current!, queue = stale.filter(x => start.assets.some(a => a.id === x)), at = sigsOf(start);
        const votes: Record<string, Record<string, Verdict>> = {}, seen: Record<string, string> = {};
        // (What the server draws is the campaign as saved: so saved first.)
        try { await saveSession(start); } catch { running.current = null; return; }
        for (let i = 0; i < queue.length; i++) {
          if (running.current !== id) return;
          const assetId = queue[i], a = start.assets.find(x => x.id === assetId)!;
          tried.current.add(`${id}|${assetId}|${at[assetId]}`);
          try {
            const r = await fetch('/api/contrast', { method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ session: id, asset: a.id, origin: location.origin, skip: chromeIds(a),
                madeBg: Object.keys(latest.current?.contrastAuto ?? {}).filter(k => k.endsWith('|bg') && latest.current?.edits.paint[k.slice(0, -3)]?.bg === latest.current?.contrastAuto?.[k]).map(k => k.slice(0, -3)) }) });
            if (!r.ok) continue; // (A failed one changes nothing and isn't tried again until the campaign is reopened.)
            const lines: Record<string, Verdict> = (await r.json()).lines ?? {};
            votes[assetId] = lines; seen[assetId] = at[assetId];
            // (Words this asset shares with others: the others measured too, so the vote is all of theirs.)
            for (const lid of Object.keys(lines)) if (!own(assetId, lid)) for (const d of latest.current?.contrastDrawers?.[lid] ?? [])
              if (!queue.includes(d) && start.assets.some(x => x.id === d)) queue.push(d);
            for (const [lid, v] of Object.entries(lines)) if (v.stuck) console.info(`contrast: ${assetId} ${lid} can't be read even with a panel (holds ${v.held})`);
          } catch { /* (As above.) */ }
        }
        if (running.current === id) { running.current = null; setSheet(s => s && s.id === id ? applyVerdicts(s, votes, seen) : s); }
      })();
    }, 4000);
    return () => clearTimeout(timer);
  }, [sheet?.id, key]); // eslint-disable-line react-hooks/exhaustive-deps
}
