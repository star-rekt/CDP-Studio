/** One asset, drawn. The single place that decides which renderer an asset
 *  gets, so the studio view and the screenshot the judge looks at cannot be
 *  two different pictures of the same thing. */
import { EmailHeader, EmailBody } from './Email';
import { AssetView } from './Asset';
import type { Doc } from '../model/compose';
import { accentFor, type TemplateSpec } from '../templates/spec';
import type { Template } from '../templates/registry';
import type { SheetAsset, Sheet } from '../sheet/types';
import { directionsFor, familyOf } from '../templates/directions';

export function One({ asset, doc, template, outlook, direction }: {
  asset: SheetAsset; doc: Doc; template: Template; outlook: TemplateSpec;
  direction?: Sheet['direction'];
}) {
  const i = asset.scope.send ? doc.sends.findIndex(s => s.id === asset.scope.send) : -1;
  const fam = familyOf(asset.format);
  // The class's accent, not the template's. A direction carries an accent of
  // its own, so taking the template's here is what put the bump social's
  // green window back to orange the moment a direction was in play.
  const dir = fam
    ? directionsFor(accentFor(outlook, asset.format)).find(x => x.id === (direction?.[fam] ?? 'a'))
    : undefined;
  if (asset.format === 'email-hero' && i >= 0) return <EmailHeader doc={doc} i={i} dir={dir} />;
  if (asset.format === 'email-body' && i >= 0) return <EmailBody doc={doc} i={i} />;
  const spec = template.formats.find(f => f.format === asset.format);
  return spec
    ? <AssetView spec={spec} asset={asset} template={outlook} dir={dir} />
    : <div className="gap">no measured geometry for {asset.format}</div>;
}
