/** Bump paid social, every ratio: the board's photo, a tilted orange ticket
 *  card (EXTRA / 20% OFF, the code and CTA row, the vertical steep&cheap
 *  wordmark) and the brand row under it. Each ratio is its own Figma frame on
 *  SC26_0058 Wk33 Bump (569:16 / 569:17 / 569:18), compiled to
 *  src/data/figma/bump-social-<ratio>.json (npm run figma:pull) -- each with
 *  its own card size and tilt (-4.03 / -2.99 / -3.39 degrees). Every box,
 *  size, colour, tilt and crop comes from there; behaviour is decided here. */
import type { SheetAsset } from '../../../sheet/types';
import { Editable } from '../../../edit/Editable';
import { Media } from '../../../edit/Media';
import { ZONE_LIST, photoFor } from '../../../model/compose';
import { useEdits, textOf } from '../../../edit/store';
import { boardFit } from '../../../model/textContracts';
import { BrandMark } from '../BrandMark';
import type { Direction } from '../../../templates/directions';
import { layerOf, typeOf, placeIn, brandSlot, type FigmaLayout } from '../../figma/layout';
import { FigmaFrame } from '../../figma/FigmaFrame';
import social1x1 from '../../../data/figma/bump-social-1x1.json';
import social4x5 from '../../../data/figma/bump-social-4x5.json';
import social9x16 from '../../../data/figma/bump-social-9x16.json';

/** Which Figma layer each editable layer is, by the part of its id after the
 *  asset's, per ratio. The Bump position check (localhost:5182) holds the
 *  render to these. */
export const BUMP_SOCIAL_FIGMA = {
  '1x1': { 'ticket/mark': '538:21744', wordmark: '538:21749', extra: '538:21788', cta: '538:21791',
    'brand/0': '538:21795', 'brand/1': '538:21797', 'brand/2': '538:21796' },
  '4x5': { 'ticket/mark': '538:21801', wordmark: '538:21806', extra: '538:21845', cta: '538:21848',
    'brand/0': '538:21852', 'brand/1': '538:21854', 'brand/2': '538:21853' },
  '9x16': { 'ticket/mark': '538:21858', wordmark: '538:21863', extra: '538:21902', cta: '538:21905',
    'brand/0': '538:21909', 'brand/1': '538:21911', 'brand/2': '538:21910' },
} as const;
/** The other layers read for geometry: the card group, the code run and the
 *  divider, and the fourth logo slot (the board's "& More"). */
const PARTS = {
  '1x1': { layout: social1x1, card: '538:21743', code: '538:21790', divider: '538:21792', more: '538:21798' },
  '4x5': { layout: social4x5, card: '538:21800', code: '538:21847', divider: '538:21849', more: '538:21855' },
  '9x16': { layout: social9x16, card: '538:21857', code: '538:21904', divider: '538:21906', more: '538:21912' },
} as const;
type Ratio = keyof typeof PARTS;
/** The board's own brands, slot by slot (the first logo's layer is just "Brand Logo"). */
const BOARD_BRANDS = ['The North Face', 'Patagonia', 'Mountain Hardwear'];
// Known logos to fall back on when a brief names a brand the library doesn't stock.
const PLACEHOLDER_BRANDS = ['the-north-face', 'patagonia', 'mountain-hardwear'];

/** Behaviour decided here:
 *  - The card and everything on it keep the board's tilt for this ratio.
 *  - Every run's contract is its board layer's (boardFit): the board's copy is
 *    the ideal count, longer copy contracts. EXTRA / 20% OFF is one field of
 *    two lines, sized by the longer.
 *  - The code | CTA row ends where the board's CTA ends and grows left;
 *    "CODE" plus the bold code word when the brief has a code, else its
 *    qualifier as one run.
 *  - Brands fill the board's logo slots (up to four; the fourth takes the
 *    board's "& More" place), the board's own brand in its exact box.
 *  FigmaFrame supplies the photo at Figma's crop and smart placement (the
 *  card moves and scales as one). */
export function BumpSocial({ asset, direction, ratio }: { asset: SheetAsset; direction?: Direction; ratio: Ratio }) {
  const { edits } = useEdits();
  const [w, h] = asset.size;
  const P = PARTS[ratio], layout = P.layout as unknown as FigmaLayout, map = BUMP_SOCIAL_FIGMA[ratio];
  const L = (id: string) => layerOf(layout, id);
  const id = asset.id;
  const card = L(P.card);
  const zone = ZONE_LIST.find(z => z.id === asset.media.photo) ?? photoFor('hike', 0);
  const photo = layout.frame.images?.[0] && layout.assets?.[layout.frame.images[0].ref];
  const clipPath = direction?.shape === 'panel' ? `path("M 30 30 H ${w - 30} V ${h - 30} H 30 Z")`
    : direction?.shape === 'notch' ? `path("M 30 30 H ${w - 30} V ${h - 30} H ${Math.round(w * .55)} V ${Math.round(h * .72)} H 30 Z")`
    : undefined;

  // "EXTRA" and "20% OFF" share one field: once it's been edited, the lines
  // being fitted are that field's own, not the brief's.
  const lead = asset.copy.lead || 'EXTRA', offer = asset.copy.offer || '20% OFF';
  const extraText = `${lead}\n${offer}`;
  const extra = L(map.extra);
  const lineFits = textOf(edits, `${id}/extra`, extraText).split('\n').map(line => boardFit(line, 'hero.offer', extra));
  const extraFit = lineFits.reduce((a, b) => b.fontSize < a.fontSize ? b : a);

  // Split so the code word can be bold without the label "CODE" also being
  // bold -- Editable is plain-string-only, so the two need their own ids.
  const codeLabel = asset.copy.code ? textOf(edits, `${id}/code/label`, 'CODE ') : undefined;
  const codeWord = asset.copy.code ? textOf(edits, `${id}/code/value`, asset.copy.code)
    : textOf(edits, `${id}/code`, asset.copy.qualifier || 'CODE AUTUMN20');
  const codeFit = boardFit(`${codeLabel ?? ''}${codeWord}`, 'hero.code', L(P.code));
  const cta = (asset.copy.cta || 'Shop Now').toUpperCase() + ' >';
  const ctaFit = boardFit(textOf(edits, `${id}/cta`, cta), 'hero.cta', L(map.cta));

  // The code | CTA row in the card's own px: it ends at the CTA's right edge,
  // its runs bottom-aligned (cap boxes, so on one baseline), the board's gaps.
  const local = (l: string) => placeIn(L(l), card) as { left: number; top: number; width: number; height: number };
  const code = local(P.code), divider = L(P.divider), ctaBox = local(map.cta);
  const div = { w: Math.min(divider.w, divider.h), h: Math.max(divider.w, divider.h) };
  const dividerLeft = local(P.divider).left + local(P.divider).width / 2 - div.w / 2;
  const gapBefore = dividerLeft - (code.left + code.width), gapAfter = ctaBox.left - (dividerLeft + div.w);
  const rowBottom = Math.max(code.top + code.height, ctaBox.top + ctaBox.height);

  const brands = asset.media.brands?.length ? asset.media.brands : ['the-north-face', 'patagonia', 'mountain-hardwear'];
  const slots = [L(map['brand/0']), L(map['brand/1']), L(map['brand/2']), L(P.more)];

  return <FigmaFrame id={id} size={[w, h]} layout={layout} zone={zone} background="#838383" sheetStyle={{ clipPath }}
    photo={photo ? { id: `${id}/photo`, src: photo.src, size: [photo.w, photo.h] } : undefined}
    fixed={brands.slice(0, 4).map((brand, n) => {
      const slot = brandSlot(slots, n, brand, BOARD_BRANDS);
      return <BrandMark key={`${brand}-${n}`} id={`${id}/brand/${n}`} name={brand}
        fallback={`/logos/brand-${PLACEHOLDER_BRANDS[n % PLACEHOLDER_BRANDS.length]}.svg`}
        style={{ position: 'absolute', left: slot.x, top: slot.y, width: slot.w, height: slot.h, objectFit: 'contain' }} />;
    })}>
    {/* The card: one tilted wrapper, everything on it in the card's own px. */}
    <div style={{ ...placeIn(card, null),
      filter: 'drop-shadow(3.24098px 3.24098px 93.5022px rgba(0,0,0,.25)) drop-shadow(3.24098px 3.24098px 5.34761px rgba(0,0,0,.25))' }}>
      {/* The board's own ticket for this ratio (its size, corners and punched
          hole, drawn from the frame), a library mark: recolourable and swappable. */}
      <Media id={`${id}/ticket/mark`} src={`/graphics/ticket-tag-${ratio}.svg`} alt="Ticket"
        title="Click to recolour, resize or swap the ticket shape from the library"
        style={placeIn(L(map['ticket/mark']), card)} />
      {/* The vertical "steep&cheap / powered by Backcountry" lockup along the card's left edge. */}
      <Media id={`${id}/wordmark`} src="/reference/flash-wordmark.png" alt="Steep & Cheap, powered by Backcountry"
        style={{ ...placeIn(L(map.wordmark), card), objectFit: 'contain' }} />
      <div style={{ ...local(map.extra), width: undefined, display: 'flex', alignItems: 'flex-start' }}>
        <Editable id={`${id}/extra`} fit={extraFit.contract}
          style={{ ...typeOf(extra, extraFit.fontSize), whiteSpace: 'pre-line' }}>{extraText}</Editable>
      </div>
      <div style={{ position: 'absolute', left: 0, width: ctaBox.left + ctaBox.width, top: 0, height: rowBottom,
        display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', whiteSpace: 'nowrap' }}>
        <div style={{ ...typeOf(L(P.code), codeFit.fontSize), marginRight: gapBefore }}>
          {codeLabel !== undefined ? <>
            <Editable as="span" id={`${id}/code/label`} fit={codeFit.contract}>{codeLabel}</Editable>
            <Editable as="span" id={`${id}/code/value`} fit={codeFit.contract} style={{ fontWeight: 800 }}>{codeWord}</Editable>
          </> : <Editable as="span" id={`${id}/code`} fit={codeFit.contract}>{codeWord}</Editable>}
        </div>
        {/* A "|" in the code's type: its cap height is the board line's 26px. */}
        <Editable as="span" id={`${id}/divider`} style={{ ...typeOf(L(P.code), codeFit.fontSize),
          marginRight: gapAfter - div.w }}>|</Editable>
        <Editable id={`${id}/cta`} fit={ctaFit.contract} style={typeOf(L(map.cta), ctaFit.fontSize)}>{cta}</Editable>
      </div>
    </div>
  </FigmaFrame>;
}
