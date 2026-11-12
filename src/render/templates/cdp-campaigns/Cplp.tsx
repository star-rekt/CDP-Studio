/** CDP's brand page (CPLP) as ContentStack modules, from the ContentStack Component Library
 *  (Card Hero 232:14663 desktop, 232:14698 mobile; Card Full Width 34:85048): one set of
 *  content drawn at the page's width -- the desktop and mobile assets share their slots
 *  (`cplp/...`), so a line or a picture changed on one is changed on both.
 *
 *  The modules, top to bottom:
 *   - the hero: a Card Hero (copy panel beside the picture, image right or left) or the Brand
 *     Billboard (a full-width picture, the brand's logo centred);
 *   - About: the brand's introduction (Expanding Text);
 *   - Shop by: a Grid of Cards, a picture and a label each;
 *   - the story: a Card Full Width (picture, header, line, button);
 *   - the products: a Product Grid of the brief's SKUs, cut out.
 *  Every picture is a photo slot (the brief's photos and products are fed into them), every line
 *  of copy editable, the logo a logo slot. */
import type { CSSProperties, ReactNode } from 'react';
import type { SheetAsset } from '../../../sheet/types';
import { Picture } from '../../../edit/Picture';
import { Editable, Ground } from '../../../edit/Editable';
import { ZONE_LIST, photoFor } from '../../../model/compose';
import { find } from '../../../model/media';
import { Logo, BC_LOGO } from './Social';
import { CPLP_LAYOUTS } from './socialLayouts';

/** The board designs (design-N) stay as they were; anything else is the module page. */
export const isCplp = (variant?: string) => !/^design-\d+$/.test(variant ?? '');

const S = '/cdp-social/';
const PH = { hero: `${S}f875b2944ef55451292f9e313280942bbbfb81a9.jpg`, a: `${S}82e0db47355d6dcb7949d9ce84a276e4775333ba.jpg`,
  b: `${S}33928d3549c0e9a91d591b55c6700de532f165f6.jpg`, c: `${S}170f805e308c00e8816b6888512e052d06f2dea9.jpg`,
  product: `${S}26bc97bdccf1f66a2eba29f307cb91745a031b33.png` };
const INK = '#000000', PANEL = '#F3F3F3', WHITE = '#FFFFFF';
const serif = '"Tiempos Headline", Georgia, serif', sans = 'Flama, "Aktiv Grotesk", system-ui, sans-serif';
const condensed = '"Flama Condensed", Flama, system-ui, sans-serif';

/** The content id both the desktop and the mobile page draw from. */
export const cplpId = (assetId: string) => assetId.replace(/^lp-(?:desktop|mobile)/, 'cplp');

export function CdpCplp({ asset, design }: { asset: SheetAsset; design?: string }) {
  const W = asset.size[0], mobile = W < 700, id = cplpId(asset.id);
  const layout = CPLP_LAYOUTS.find(l => l.id === design)?.id ?? 'cplp-right';
  const zone = ZONE_LIST.find(z => z.id === asset.media.photo) ?? photoFor('hike', 0);
  const brand = asset.media.brands?.[0] || '', item = brand ? find(brand) : undefined;
  const logoSrc = item?.kind === 'brand' ? item.file : BC_LOGO;
  const pad = mobile ? 24 : 64, inner = W - 2 * pad;
  const t = (size: number, family: string, weight: number, extra: CSSProperties = {}): CSSProperties =>
    ({ fontFamily: family, fontWeight: weight, fontSize: size, lineHeight: 1.2, color: INK, margin: 0, ...extra });
  const line = (key: string, value: string, style: CSSProperties) => <Editable id={`${id}/${key}`} style={style}>{value}</Editable>;
  // A button: its shape, its label (editable) on it.
  const button = (key: string, label: string, dark = true) => <div style={{ background: dark ? INK : WHITE, borderRadius: 3,
    padding: mobile ? '10px 24px' : '13px 32px', display: 'inline-block' }}>
    <Editable id={`${id}/${key}`} style={{ ...t(mobile ? 16 : 18, sans, 650, { color: dark ? WHITE : INK }), whiteSpace: 'nowrap' }}>{label}</Editable>
  </div>;
  const photo = (key: string, w: number, h: number, src: string, extra: CSSProperties = {}) =>
    <Picture id={`${id}/${key}`} zone={zone} initialSrc={src} slot style={{ position: 'relative', width: w, height: h, overflow: 'hidden', flex: 'none', ...extra }} />;
  const section = (children: ReactNode, style: CSSProperties = {}) =>
    <div style={{ position: 'relative', width: W, boxSizing: 'border-box', ...style }}>{children}</div>;

  const headline = asset.copy.title || `Introducing ${brand || 'the brand'}`, sub = asset.copy.body || '';
  const cta = asset.copy.cta || 'Shop Now', cta2 = asset.copy.cta2;
  // The Card Hero's copy panel: eyebrow, headline, line, one or two buttons (the module's own type).
  const copyPanel = (w: number, h: number) => <div style={{ width: w, height: h, background: PANEL, boxSizing: 'border-box', flex: 'none',
    padding: mobile ? '24px' : '0 64px', display: 'flex', flexDirection: 'column', justifyContent: mobile ? 'flex-start' : 'center', gap: mobile ? 12 : 16 }}>
    {line('hero/eyebrow', (brand || 'Brand').toUpperCase(), t(mobile ? 28 : 34, condensed, 650, { letterSpacing: '0.02em' }))}
    {line('hero/headline', headline, t(mobile ? 40 : 60, serif, 400, { lineHeight: 1.05 }))}
    {sub && line('hero/line', sub, t(mobile ? 18 : 22, sans, 600, { lineHeight: 1.45 }))}
    <div style={{ display: 'flex', gap: 16, marginTop: mobile ? 8 : 16 }}>{button('hero/cta', cta)}{cta2 && button('hero/cta-2', cta2)}</div>
  </div>;

  const heroH = mobile ? 568 : Math.round(W / 2);
  const hero = layout === 'cplp-billboard'
    // The Brand Billboard: the picture full width (3:1 on desktop, 4:3 on mobile), the logo on it, centred.
    ? section(<>
        {photo('hero/background/photo', W, mobile ? 270 : Math.round(W / 3), PH.hero)}
        <Logo id={`${id}/hero/brand/0`} src={logoSrc} fill={WHITE} alt={brand || 'Backcountry'}
          b={{ left: W * 0.3, top: (mobile ? 270 : W / 3) * 0.3, width: W * 0.4, height: (mobile ? 270 : W / 3) * 0.4 }} />
        <div style={{ padding: `${mobile ? 24 : 40}px ${pad}px`, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
          {line('hero/headline', headline, t(mobile ? 34 : 52, serif, 400))}
          {sub && line('hero/line', sub, t(mobile ? 18 : 22, sans, 600))}
          <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>{button('hero/cta', cta)}{cta2 && button('hero/cta-2', cta2)}</div>
        </div>
      </>)
    : mobile
      ? section(<>{photo('hero/background/photo', W, 270, PH.hero)}{copyPanel(W, heroH - 270)}</>)
      : section(<div style={{ display: 'flex', flexDirection: layout === 'cplp-left' ? 'row-reverse' : 'row' }}>
          {copyPanel(Math.round(W * 3 / 7), heroH)}{photo('hero/background/photo', W - Math.round(W * 3 / 7), heroH, PH.hero)}
        </div>);

  const about = section(<div style={{ padding: `${mobile ? 40 : 72}px ${pad}px`, display: 'flex', flexDirection: 'column', gap: 16,
    maxWidth: mobile ? undefined : 960, margin: '0 auto', textAlign: mobile ? 'left' : 'center', boxSizing: 'border-box' }}>
    {line('about/title', `About ${brand || 'the brand'}`, t(mobile ? 28 : 34, condensed, 650, { letterSpacing: '0.02em', textTransform: 'uppercase' }))}
    {line('about/body', 'The brand’s introduction.', t(mobile ? 16 : 20, sans, 400, { lineHeight: 1.6 }))}
  </div>);

  // A Grid of Cards: square tiles, three across on desktop, two on mobile.
  const n = 3, cols = mobile ? 2 : 3, gap = mobile ? 12 : 24, tile = Math.floor((inner - gap * (cols - 1)) / cols);
  const tiles = section(<div style={{ padding: `0 ${pad}px ${mobile ? 40 : 72}px` }}>
    {line('tiles/title', `Shop ${brand || 'the brand'}`, t(mobile ? 28 : 34, condensed, 650, { letterSpacing: '0.02em', textTransform: 'uppercase', marginBottom: 24 }))}
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${tile}px)`, gap }}>
      {Array.from({ length: n }, (_, i) => <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {photo(`tile-${i + 1}/photo`, tile, tile, [PH.a, PH.b, PH.c][i])}
        {line(`tile-${i + 1}/label`, ['New Arrivals', 'Best Sellers', 'Shop All'][i], t(mobile ? 16 : 20, sans, 650))}
      </div>)}
    </div>
  </div>);

  // A Card Full Width: the picture, then its header, a line and a button.
  const storyH = mobile ? Math.round(inner * 0.75) : Math.round(inner * 0.45);
  const story = section(<div style={{ padding: `0 ${pad}px ${mobile ? 40 : 72}px`, display: 'flex', flexDirection: 'column', gap: 12 }}>
    {photo('story/frame/photo', inner, storyH, PH.c)}
    {line('story/header', headline, t(mobile ? 22 : 26, sans, 700, { marginTop: 12 }))}
    {line('story/line', sub || 'A line about the story.', t(mobile ? 16 : 20, sans, 400))}
    <div style={{ marginTop: 8 }}>{button('story/cta', cta)}</div>
  </div>);

  // A Product Grid: the brief's SKUs, cut out on light cards, a name under each.
  const pc = mobile ? 2 : 4, pw = Math.floor((inner - gap * (pc - 1)) / pc);
  const products = section(<div style={{ padding: `0 ${pad}px ${mobile ? 48 : 80}px` }}>
    {line('products/title', 'Featured products', t(mobile ? 28 : 34, condensed, 650, { letterSpacing: '0.02em', textTransform: 'uppercase', marginBottom: 24 }))}
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${pc}, ${pw}px)`, gap }}>
      {Array.from({ length: 4 }, (_, i) => <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ background: PANEL, width: pw, height: pw, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {photo(`product-${i + 1}/product/photo`, Math.round(pw * 0.86), Math.round(pw * 0.86), PH.product, { background: 'transparent' })}
        </div>
        {line(`product-${i + 1}/name`, 'Product name', t(mobile ? 15 : 17, sans, 600))}
      </div>)}
    </div>
  </div>);

  return <Ground id={`${asset.id}/fill`} className="sheet" data-figma-compiled="" style={{ width: W, position: 'relative', background: WHITE }}>
    {hero}{about}{tiles}{story}{products}
  </Ground>;
}

/** The Brand Billboard on its own (the brief's "Brand Billboard"): a full-width picture, the logo centred. */
export function CdpBillboard({ asset }: { asset: SheetAsset }) {
  const [W, H] = asset.size, id = asset.id;
  const zone = ZONE_LIST.find(z => z.id === asset.media.photo) ?? photoFor('hike', 0);
  const brand = asset.media.brands?.[0] || '', item = brand ? find(brand) : undefined;
  return <Ground id={`${id}/fill`} className="sheet" data-figma-compiled="" style={{ width: W, height: H, position: 'relative', overflow: 'hidden', background: INK }}>
    <Picture id={`${id}/background/photo`} zone={zone} initialSrc={PH.hero} slot style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} />
    <Logo id={`${id}/brand/0`} src={item?.kind === 'brand' ? item.file : BC_LOGO} fill={WHITE} alt={brand || 'Backcountry'}
      b={{ left: W * 0.3, top: H * 0.24, width: W * 0.4, height: H * 0.36 }} />
    {/* A line under the logo: the brief's subheadline (editable; empty it to leave the logo alone). */}
    <Editable id={`${id}/line`} style={{ position: 'absolute', left: W * 0.1, top: H * 0.68, width: W * 0.8, textAlign: 'center',
      fontFamily: sans, fontWeight: 600, fontSize: H * 0.07, color: WHITE, textShadow: '0 2px 12px rgba(0,0,0,.35)' }}>
      {asset.copy.body || asset.copy.title || brand || 'Backcountry'}</Editable>
  </Ground>;
}
