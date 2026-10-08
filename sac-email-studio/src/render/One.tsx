/** One asset, drawn. The single place that decides which renderer an asset
 *  gets, so the studio view and the screenshot the judge looks at cannot be
 *  two different pictures of the same thing. */
import { EmailHeader, EmailBody } from './Email';
import { AssetView } from './Asset';
import type { Doc } from '../model/compose';
import type { TemplateSpec } from '../templates/spec';
import type { Template } from '../templates/registry';
import type { SheetAsset } from '../sheet/types';

export function One({ asset, doc, template, outlook }: {
  asset: SheetAsset; doc: Doc; template: Template; outlook: TemplateSpec;
}) {
  const i = asset.scope.send ? doc.sends.findIndex(s => s.id === asset.scope.send) : -1;
  if (asset.format === 'email-hero' && i >= 0) return <EmailHeader doc={doc} i={i} />;
  if (asset.format === 'email-body' && i >= 0) return <EmailBody doc={doc} i={i} />;
  const spec = template.formats.find(f => f.format === asset.format);
  return spec
    ? <AssetView spec={spec} asset={asset} template={outlook} />
    : <div className="gap">no measured geometry for {asset.format}</div>;
}
