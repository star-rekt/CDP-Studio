/** CDP socials: five layouts, each drawn at every size from one set of content
 *  -- IG Story 9:16 and paid 1x1, 4x5 and 9x16 (the user, 2026-11-11: the
 *  boards' ten stories were five layouts at one size, the paid set one design).
 *
 *  Every layout has the same layers, each a slot the studio already edits:
 *  the background (a full-bleed photo slot: a photo, a GIF or a video), the
 *  logo (a logo slot; Backcountry's until one is picked), the headline and the
 *  line under it (text), the CTA (a button that moves as one) and, in three
 *  of them, a product cut-out (a cut-out slot) or a framed photo.
 *
 *  Text, logo and button keep inside Meta's safe zones, as the Template for
 *  Brands bases mark them: on 9:16, 285 px clear at the top, 297 at the bottom
 *  and 105 at each side (of 1080 × 1920); 1x1 and 4x5 keep a margin all round,
 *  their logo at the bottom centre. Each layout places its layers by
 *  fractions of that safe area, so one layout reads at every size.
 *
 *  Starting pictures are the boards' own (Picture, Rossignol, Cardiff). */
import type { CSSProperties } from 'react';
import type { SheetAsset } from '../../../sheet/types';
import { Picture } from '../../../edit/Picture';
import { Editable, Ground } from '../../../edit/Editable';
import { Media } from '../../../edit/Media';
import { ZONE_LIST, photoFor } from '../../../model/compose';
import { find } from '../../../model/media';
import { CdpMove } from './Background';
import { SOCIAL_LAYOUTS } from './socialLayouts';

export { SOCIAL_FORMATS, SOCIAL_LAYOUTS } from './socialLayouts';
type LayoutId = (typeof SOCIAL_LAYOUTS)[number]['id'];

/** The asset's layout; anything else (a board's "design-N" from before) is the first,
 *  as the studio's picker shows it. */
export const socialLayout = (design?: string): LayoutId =>
  SOCIAL_LAYOUTS.find(l => l.id === design)?.id ?? 'layout-1';

const A = '/figma-assets/cdp-campaigns/';
const PHOTO = {
  couple: `${A}82e0db47355d6dcb7949d9ce84a276e4775333ba.jpg`,
  slope: `${A}33928d3549c0e9a91d591b55c6700de532f165f6.jpg`,
  framed: `${A}170f805e308c00e8816b6888512e052d06f2dea9.jpg`,
  skier: `${A}7127cb7f6e921961868c0cf00887f3379c98f2c3.png`,
  rider: `${A}f875b2944ef55451292f9e313280942bbbfb81a9.jpg`,
  paper: `${A}94df9c5c768a147a8b1076e272887128e6c94f33.jpg`,
  boards: `${A}26bc97bdccf1f66a2eba29f307cb91745a031b33.png`,
};
const BC_LOGO = '/graphics/cdp-campaigns-backcountry-standard-white-1bf3ii.svg';
const INK = '#121212', WHITE = '#FFFFFF', SANDSTONE = '#F4EDE1';

type Box = { left: number; top: number; width: number; height: number };
const at = (b: Box): CSSProperties => ({ position: 'absolute', left: b.left, top: b.top, width: b.width, height: b.height });

export function CdpSocial({ asset, design }: { asset: SheetAsset; design?: string }) {
  const layout = socialLayout(design ?? asset.variant);
  const [W, H] = asset.size;
  const story = asset.format === 'paid-social-story', tall = H / W > 1.5;
  // The safe area: Meta's guides on 9:16, a margin all round on the feed sizes.
  const S = tall ? { x: W * 105 / 1080, y: H * 285 / 1920, w: W - 2 * W * 105 / 1080, h: H - H * (285 + 297) / 1920 }
    : { x: W * 0.07, y: H * 0.07, w: W * 0.86, h: H * 0.86 };
  const id = asset.id, k = W / 1080, short = H < 1400;
  const zone = ZONE_LIST.find(z => z.id === asset.media.photo) ?? photoFor('hike', 0);
  const headline = asset.copy.title || 'Headline', line = asset.copy.body || '', cta = asset.copy.cta || 'Shop Now';
  // The ground is light behind a product (layout 4): dark type and a dark logo there.
  const light = layout === 'layout-4';
  const ink = light ? INK : WHITE;
  const shadow = light ? undefined : '0 2px 12px rgba(0,0,0,.35)';

  const box = (x: number, y: number, w: number, h: number): Box => ({ left: S.x + x * S.w, top: S.y + y * S.h, width: w * S.w, height: h * S.h });
  const type = (size: number, family: string, weight: number, extra: CSSProperties = {}): CSSProperties => ({
    fontFamily: family, fontWeight: weight, fontSize: size * k * (short ? 0.82 : 1), lineHeight: 1.08, color: ink,
    textShadow: shadow, margin: 0, ...extra });
  const serif = '"Tiempos Headline", Georgia, serif', sans = 'Flama, "Aktiv Grotesk", system-ui, sans-serif';
  const condensed = '"Flama Condensed", Flama, system-ui, sans-serif';

  const background = (src: string) =>
    <Picture id={`${id}/background/photo`} zone={zone} initialSrc={src} slot style={at({ left: 0, top: 0, width: W, height: H })} />;
  // The logo: the brief's brand where the library has it, else Backcountry's (recoloured for the ground).
  const brand = asset.media.brands?.[0], item = brand ? find(brand) : undefined;
  const logo = (b: Box) => <Media id={`${id}/brand/0`} src={item?.kind === 'brand' ? item.file : BC_LOGO}
    fill={light ? INK : WHITE} alt={brand || 'Backcountry'} style={{ ...at(b), objectFit: 'contain' }} />;
  const text = (key: 'headline' | 'line', value: string, b: Box, style: CSSProperties) => value
    ? <Editable id={`${id}/${key}`} style={{ ...at(b), display: 'flex', flexDirection: 'column', justifyContent: 'center', ...style }}>{value}</Editable>
    : null;
  // The CTA: a link sticker on a story, a button on paid -- one block, moved as one.
  const button = (b: Box) => <CdpMove id={`${id}/cta/button`}>
    <div style={{ ...at(b), borderRadius: story ? b.height / 2 : 6 * k, background: story ? WHITE : light ? INK : WHITE,
      boxShadow: '0 2px 10px rgba(0,0,0,.18)' }} />
    <Editable id={`${id}/cta`} style={{ ...at(b), display: 'flex', alignItems: 'center', justifyContent: 'center',
      ...type(story ? 40 : 44, condensed, 600, { color: story ? '#2A6BD1' : light ? WHITE : INK, textShadow: undefined, letterSpacing: '0.04em',
        textTransform: 'uppercase' }) }}>{story ? `🔗 ${cta}` : cta}</Editable>
  </CdpMove>;
  const product = (b: Box) => <Picture id={`${id}/product/photo`} zone={zone} initialSrc={PHOTO.boards} slot style={at(b)} />;

  const sheet = (children: React.ReactNode, ground = INK) =>
    <Ground id={`${id}/fill`} className="sheet" data-figma-compiled="" style={{ width: W, height: H, position: 'relative', overflow: 'hidden', background: ground }}>
      {children}
    </Ground>;

  const ctaBox = box(0.22, 0.9, 0.56, 0.1 * (tall ? 0.8 : 1));
  const logoTop = box(0.3, 0, 0.4, 0.07);
  const logoBottom = box(0.34, 0.92, 0.32, 0.08);

  switch (layout) {
    case 'layout-2': return sheet(<>
      {background(PHOTO.slope)}
      <Picture id={`${id}/frame/photo`} zone={zone} initialSrc={PHOTO.framed} slot
        style={{ ...at(box(0.04, 0.08, 0.92, tall ? 0.55 : 0.5)), border: `${12 * k}px solid ${WHITE}`, boxSizing: 'border-box' }} />
      {logo(logoTop)}
      {text('headline', headline, box(0, tall ? 0.66 : 0.6, 1, 0.12), type(64, serif, 600, { textAlign: 'center' }))}
      {text('line', line, box(0.05, tall ? 0.77 : 0.72, 0.9, 0.1), type(32, sans, 500, { textAlign: 'center' }))}
      {button(ctaBox)}
    </>);
    case 'layout-3': return sheet(<>
      {background(PHOTO.skier)}
      {logo(logoTop)}
      {text('headline', headline, box(0, 0.1, 1, 0.2), type(96, serif, 600, { textAlign: 'center' }))}
      {text('line', line, box(0.08, 0.3, 0.84, 0.1), type(34, condensed, 600, { textAlign: 'center', letterSpacing: '0.05em', textTransform: 'uppercase' }))}
      {button(ctaBox)}
    </>);
    case 'layout-4': return sheet(<>
      {text('headline', headline, box(0, 0, 0.9, 0.16), type(72, serif, 600, { textAlign: 'left' }))}
      {text('line', line, box(0, 0.16, 0.8, 0.1), type(32, sans, 500, { textAlign: 'left' }))}
      {product(box(0.05, 0.28, 0.9, tall ? 0.54 : 0.5))}
      {story ? logo(box(0.62, 0.84, 0.38, 0.05)) : logo(logoBottom)}
      {button(story ? ctaBox : box(0.22, 0.8, 0.56, 0.1))}
    </>, SANDSTONE);
    case 'layout-5': return sheet(<>
      {background(PHOTO.rider)}
      {text('headline', headline, box(0, 0, 1, 0.14), type(80, serif, 600, { textAlign: 'center' }))}
      {text('line', line, box(0.05, 0.14, 0.9, 0.07), type(34, sans, 500, { textAlign: 'center' }))}
      {/* The torn-paper panel: a photo slot (the board's paper), the product cut out on it. */}
      <Picture id={`${id}/panel/photo`} zone={zone} initialSrc={PHOTO.paper} slot
        style={{ ...at(box(0.02, 0.24, 0.96, tall ? 0.58 : 0.54)), clipPath: TORN }} />
      {product(box(0.08, 0.27, 0.84, tall ? 0.52 : 0.48))}
      {story ? <>{logo(box(0.34, tall ? 0.83 : 0.79, 0.32, 0.055))}{button(ctaBox)}</> : logo(logoBottom)}
      {!story && button(box(0.22, tall ? 0.83 : 0.8, 0.56, 0.08))}
    </>);
    default: return sheet(<>
      {background(PHOTO.couple)}
      {logo(logoTop)}
      {text('headline', headline, box(0, tall ? 0.62 : 0.52, 1, 0.14), type(72, serif, 600, { textAlign: 'center' }))}
      {text('line', line, box(0.06, tall ? 0.76 : 0.68, 0.88, 0.1), type(34, sans, 500, { textAlign: 'center' }))}
      {button(ctaBox)}
    </>);
  }
}

/** A torn edge top and bottom (the board's paper panel), as a clip path in fractions. */
const TORN = `polygon(${[
  ...Array.from({ length: 21 }, (_, i) => `${i * 5}% ${[1.5, 0.4, 2.2, 0.8, 1.9, 0.2, 1.4, 2.4, 0.6, 1.7, 0.3, 2, 1.1, 0.5, 2.3, 0.9, 1.6, 0.2, 1.8, 0.7, 1.2][i]}%`),
  ...Array.from({ length: 21 }, (_, i) => `${100 - i * 5}% ${[98.4, 99.6, 97.8, 99.1, 98, 99.8, 98.6, 97.6, 99.4, 98.3, 99.7, 98, 98.9, 99.5, 97.7, 99.1, 98.4, 99.8, 98.2, 99.3, 98.8][i]}%`),
].join(', ')})`;
