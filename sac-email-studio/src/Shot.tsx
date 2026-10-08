/** The view the judge photographs: one asset, at its own size, with no studio
 *  chrome around it.
 *
 *  It loads the session off disk rather than rebuilding from the bundled
 *  brief, which is what makes the verdict worth having -- the judge sees this
 *  campaign, with this designer's edits on it, and not a clean render of
 *  something nobody is looking at any more.
 *
 *  It renders through the same `One` the studio does, so the thing being
 *  judged is the thing being designed.
 */
import { useEffect, useMemo, useState } from 'react';
import { compose } from './model/compose';
import { loadSession } from './session/store';
import { templateById } from './templates/registry';
import { specById } from './templates/spec';
import { One } from './render/One';
import { Ctx, EMPTY } from './edit/store';
import type { Sheet } from './sheet/types';

const NOOP = {
  mode: 'preview' as const, selected: null,
  select: () => {}, setText: () => {}, nudge: () => {}, resize: () => {},
  setPic: () => {}, reset: () => {}, resetAll: () => {},
};

const Say = ({ children }: { children: string }) =>
  <pre style={{ font: '14px monospace', padding: 24 }}>{children}</pre>;

export default function Shot({ id, session }: { id: string; session: string }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    loadSession(session).then(setSheet,
      e => setErr(e instanceof Error ? e.message : String(e)));
  }, [session]);

  const doc = useMemo(() => sheet ? compose(sheet.brief.text) : null, [sheet]);

  if (err) return <Say>{`could not open session ${session}: ${err}`}</Say>;
  if (!sheet || !doc) return <Say>opening…</Say>;

  const asset = sheet.assets.find(a => a.id === id);
  const template = templateById(sheet.templateId);
  const outlook = specById(sheet.templateId);
  if (!asset || !template || !outlook)
    return <Say>{`no asset ${id} in ${sheet.name}`}</Say>;

  return (
    <Ctx.Provider value={{ ...NOOP, edits: sheet.edits ?? EMPTY }}>
      <div style={{ width: asset.size[0], background: '#fff' }}>
        <One asset={asset} doc={doc} template={template} outlook={outlook} />
      </div>
    </Ctx.Provider>
  );
}
