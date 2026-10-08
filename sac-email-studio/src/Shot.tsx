/** The view the judge photographs: one asset, at its own size, with no studio
 *  chrome around it.
 *
 *  It renders through the same `One` the studio does, so the thing being
 *  judged is the thing being designed. Edits are not applied -- there is
 *  nowhere yet to save them -- so a verdict is on what the sheet produces,
 *  which is the right unit anyway: it is the sheet the Figma export and the
 *  PNGs are both built from.
 */
import { useMemo } from 'react';
import { compose } from './model/compose';
import { buildSheet } from './sheet/build';
import { templateById } from './templates/registry';
import { specById } from './templates/spec';
import { One } from './render/One';
import { Ctx, EMPTY } from './edit/store';
import BRIEF_TEXT from './data/brief.txt?raw';

export default function Shot({ id, templateId }: { id: string; templateId: string }) {
  const sheet = useMemo(() => buildSheet(BRIEF_TEXT, templateId), [templateId]);
  const doc = useMemo(() => compose(BRIEF_TEXT), []);
  const asset = sheet.assets.find(a => a.id === id);
  const template = templateById(templateId);
  const outlook = specById(templateId);

  if (!asset || !template || !outlook)
    return <pre style={{ font: '14px monospace', padding: 24 }}>no asset {id} on {templateId}</pre>;

  const api = {
    edits: EMPTY, mode: 'preview' as const, selected: null,
    select: () => {}, setText: () => {}, nudge: () => {}, resize: () => {},
    setPic: () => {}, reset: () => {}, resetAll: () => {},
  };

  return (
    <Ctx.Provider value={api}>
      <div style={{ width: asset.size[0], background: '#fff' }}>
        <One asset={asset} doc={doc} template={template} outlook={outlook} />
      </div>
    </Ctx.Provider>
  );
}
