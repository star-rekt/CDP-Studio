/** One asset, drawn. The single place that decides which renderer an asset
 *  gets, so the studio view and the screenshot the judge looks at cannot be
 *  two different pictures of the same thing. */
import { EmailBody } from './Email';
import { AssetView } from './Asset';
import type { Doc } from '../model/compose';
import { accentFor, type TemplateSpec } from '../templates/spec';
import type { Template } from '../templates/registry';
import type { SheetAsset, Sheet } from '../sheet/types';
import { directionsFor, familyOf } from '../templates/directions';
import { BumpEmailHero } from './templates/BumpEmail';
import { AutumnEmailHero } from './templates/AutumnEmail';
import { FlashEmailHero } from './templates/FlashEmail';
import { AutumnSocial } from './templates/AutumnSocial';
import { BumpSocial } from './templates/BumpSocial';
import { BadgingMock, CampaignBanner, GlobalText } from './templates/SiteCommerce';
import { BoardHero } from './templates/BoardHero';
import { FlashSocial } from './templates/FlashSocial';
import { BumpTile } from './templates/BumpTile';
import { DerivedSite, DerivedTile } from './templates/BoardExtras';
import { useEdits } from '../edit/store';
import { Media } from '../edit/Media';
import { Movable } from '../edit/Editable';
import { SuggestedImage } from '../edit/Picture';
import { matchImage } from '../model/matchImage';

type Props = {
  asset: SheetAsset; doc: Doc; template: Template; outlook: TemplateSpec;
  direction?: Sheet['direction'];
};

export function One(props: Props) {
  const api = useEdits();
  const graphics = api.edits.graphics?.[props.asset.id] ?? [];
  const base = <SuggestedImage.Provider value={matchImage(props.asset, api.library)}>
    <OneBase {...props} />
  </SuggestedImage.Provider>;
  if (!graphics.length) return base;
  return <div className="layered-sheet" style={{ position:'relative', width:props.asset.size[0] }}>
    {base}
    {graphics.map(layer => {
      const slot = `${props.asset.id}/graphic/${layer.id}/mark`;
      return <Movable key={layer.id} id={`${slot}/group`}
        style={{ position:'absolute', left:layer.left, top:layer.top,
          width:layer.width, height:layer.height, zIndex:50 }}>
        <Media id={slot} src={layer.src} alt={layer.name}
          style={{ width:layer.width, height:layer.height, objectFit:'contain' }} />
      </Movable>;
    })}
  </div>;
}

function OneBase({ asset, doc, template, outlook, direction }: Props) {
  const i = asset.scope.send ? doc.sends.findIndex(s => s.id === asset.scope.send) : -1;
  const fam = familyOf(asset.format);
  // The class's accent, not the template's. A direction carries an accent of
  // its own, so taking the template's here is what put the bump social's
  // green window back to orange the moment a direction was in play.
  const dir = fam
    ? directionsFor(accentFor(outlook, asset.format)).find(x => x.id === (direction?.[fam] ?? 'a'))
    : undefined;
  if (asset.format === 'email-body' && i >= 0) {
    const heroSpec = template.formats.find(f => f.format === 'email-hero');
    const heroAsset: SheetAsset = heroSpec ? {
      ...asset, id: `${asset.id}/hero`, format: 'email-hero', size: heroSpec.size,
      sections: undefined,
    } : asset;
    const hero = outlook.id === 'sc26_0060'
      ? <BumpEmailHero doc={doc} i={i} variant={asset.variant} />
      : outlook.id === 'sc26_0058'
      ? <AutumnEmailHero doc={doc} i={i} />
      : outlook.id === 'sc26_0021'
      ? <FlashEmailHero doc={doc} i={i} variant={asset.variant} />
      : heroSpec
      ? <AssetView spec={heroSpec} asset={heroAsset} template={outlook} dir={dir} />
      : undefined;
    return <EmailBody doc={doc} i={i} hero={hero} templateId={outlook.id} />;
  }
  if (asset.format === 'email-hero' && i >= 0 && outlook.id === 'sc26_0060')
    return <BumpEmailHero doc={doc} i={i} variant={asset.variant} />;
  if (asset.format === 'email-hero' && i >= 0 && outlook.id === 'sc26_0058')
    return <AutumnEmailHero doc={doc} i={i} />;
  if (asset.format === 'email-hero' && i >= 0 && outlook.id === 'sc26_0021')
    return <FlashEmailHero doc={doc} i={i} variant={asset.variant} />;
  if (outlook.id === 'sc26_0058' && asset.format.startsWith('paid-social-'))
    return <AutumnSocial asset={asset} />;
  if (outlook.id === 'sc26_0060' && asset.format.startsWith('paid-social-'))
    return <BumpSocial asset={asset} />;
  if (outlook.id === 'sc26_0021' && asset.format.startsWith('paid-social-'))
    return <FlashSocial asset={asset} />;
  if (asset.format === 'hero-desktop')
    return <BoardHero asset={asset} templateId={outlook.id} />;
  if (outlook.id === 'sc26_0060' && asset.format === 'cplp-tile')
    return <BumpTile asset={asset} />;
  if (asset.format === 'cplp-tile')
    return <DerivedTile asset={asset} templateId={outlook.id} />;
  if (['hero-mobile','logo-strip','compact-mobile','text-banner',
       'text-banner-mobile','text-link'].includes(asset.format))
    return <DerivedSite asset={asset} templateId={outlook.id} />;
  if (asset.format === 'cb')
    return <CampaignBanner asset={asset} templateId={outlook.id} />;
  if (asset.format === 'gt')
    return <GlobalText asset={asset} templateId={outlook.id} />;
  if (asset.format === 'pdp-badging-mock' || asset.format === 'plp-badging-mock')
    return <BadgingMock asset={asset} templateId={outlook.id} />;
  const spec = template.formats.find(f => f.format === asset.format);
  return spec
    ? <AssetView spec={spec} asset={asset} template={outlook} dir={dir} />
    : <div className="gap">no measured geometry for {asset.format}</div>;
}
