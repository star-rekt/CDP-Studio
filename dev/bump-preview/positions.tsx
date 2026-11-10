/** Position check: each template rendered with its Figma frame's own copy,
 *  every mapped layer's box measured off the page and compared with the box
 *  Figma has for it. Read-only edit state; no session is touched.
 *
 *    /positions.html   table + overlay (Figma render on top, slider fades it;
 *                      magenta = Figma's box, cyan = ours)
 *
 *  window.__positions holds the rows for scripts/check-positions.mjs; the
 *  check itself is ./positionsCheck.tsx, shared with the Bump page (5182). */
import { createRoot } from 'react-dom/client';
import { Check, type Target } from './positionsCheck';
import type { SheetAsset } from '../../src/sheet/types';
import type { FigmaLayout } from '../../src/render/figma/layout';
import { photoFor, type Doc } from '../../src/model/compose';
import { Flash, FLASH_HERO_FIGMA } from '../../src/render/templates/flash/BoardHero';
import { FlashEmailHero, FLASH_EMAIL_FIGMA, FLASH_EMAIL_TOMORROW_FIGMA, FLASH_EMAIL_TODAY_FIGMA } from '../../src/render/templates/flash/FlashEmail';
import flashHero from '../../src/data/figma/flash-hero.json';
import flashEmailHero from '../../src/data/figma/flash-email-hero.json';
import flashEmailTomorrow from '../../src/data/figma/flash-email-tomorrow.json';
import flashEmailToday from '../../src/data/figma/flash-email-today.json';
import flashEmailHeroBand from '../../src/data/figma/flash-email-hero-band.json';
import { FlashSocial, FLASH_SOCIAL_FIGMA } from '../../src/render/templates/flash/FlashSocial';
import { FlashEmailBody } from '../../src/render/templates/flash/FlashEmailBody';
import bodyCategories from '../../src/data/figma/flash-body-categories.json';
import bodyHeading from '../../src/data/figma/flash-body-heading.json';
import bodyPicks from '../../src/data/figma/flash-body-picks.json';
import bodyPicksCta from '../../src/data/figma/flash-body-picks-cta.json';
import bodyDealLeft from '../../src/data/figma/flash-body-deal-left.json';
import bodyDealRight from '../../src/data/figma/flash-body-deal-right.json';
import flashSocial1x1 from '../../src/data/figma/flash-social-1x1.json';
import flashSocial4x5 from '../../src/data/figma/flash-social-4x5.json';
import flashSocial9x16 from '../../src/data/figma/flash-social-9x16.json';


const heroAsset: SheetAsset = { id: 'hero-desktop/positions/launch', format: 'hero-desktop', size: [1418, 906], scope: {},
  label: 'Flash hero desktop', variant: 'launch', media: {}, because: 'position-check',
  copy: { title: 'FLASH SALE', offer: '70 % OFF', body: 'UP TO 70% OFF', marquee: '3 DAYS ONLY',
    code: 'x', qualifier: 'Spring gear, apparel & more', cta: 'Shop Now' } };
/** Just enough of a session for the Flash launch email to read its board's own copy. */
const emailDoc = { brief: { name: 'Flash Sale', type: 'flash-sale', percent: '70', duration: '3 DAYS ONLY',
    offer: 'Up to 70% off', brands: ['La Sportiva', 'Outdoor Research', 'Mountain Hardwear', 'Osprey'] },
  sends: [{ id: 'E1', label: 'Email 1', photo: photoFor('hike', 0), sections: [{ kind: 'hero', design: 'Flash Sale',
    copy: '', cta: 'Shop Now', offer: 'Up to 70% off' }] }] } as unknown as Doc;
/** Email 2 (ends tomorrow): the board's own urgency, categories and CTA. */
const tomorrowDoc = { ...emailDoc, brief: { ...emailDoc.brief, duration: 'ENDS TOMORROW',
    brands: ['Merrell', 'Outdoor Research', 'Scarpa', 'Mountain Hardwear'] },
  sends: [{ ...emailDoc.sends[0], sections: [{ kind: 'hero', design: 'Flash Sale', copy: '', cta: 'Shop All Sale',
    offer: 'Up to 70% off' }, { kind: 'categoryTiles', items: ['Men’s Apparel', 'Women’s Apparel', 'Footwear',
    'Camp Gear', 'Climb Gear', 'Daypacks'].map(name => ({ name })) }] }] } as unknown as Doc;

/** A Flash paid social at one ratio, with its board's own copy. */
const socialTarget = (ratio: '1x1' | '4x5' | '9x16', layout: unknown, size: [number, number]): Target => {
  const asset: SheetAsset = { id: `paid-social-${ratio}/positions/base`, format: `paid-social-${ratio}`, size, scope: {},
    label: `Flash social ${ratio}`, variant: 'base', media: {}, because: 'position-check',
    copy: { title: 'FLASH SALE', offer: '75 % OFF', body: 'UP TO 75% OFF', marquee: '3 DAYS ONLY' } };
  return { slug: `flash-social-${ratio}`, layout: layout as FigmaLayout, map: FLASH_SOCIAL_FIGMA[ratio],
    prefix: `${asset.id}/flash-social`, render: () => <FlashSocial asset={asset} /> };
};

/** Email 1's body with the board's own sections, for the body checks. */
const bodyDoc = { ...emailDoc, sends: [{ ...emailDoc.sends[0], tb: '', sections: [
  { kind: 'categoryTiles', title: '', header: 'Top Categories', cta: '', items: ['Men’s Apparel', 'Women’s Apparel',
    'Footwear', 'Camp Gear', 'Climb Gear', 'Daypacks'].map(name => ({ name })) },
  { kind: 'productRecs', title: '', header: 'Flash Sale Top Picks', cta: 'See More', count: 4 },
  { kind: 'moreDeals', title: '', header: 'More Current Deals', items: [
    { name: 'Rainwear', percent: '75', cta: 'Shop Now' }, { name: 'Backpacks', percent: '60', cta: 'Shop Now' }] },
] }] } as unknown as Doc;
const bodyTarget = (slug: string, layout: unknown, frame: string, map: Record<string, string>, origin?: [number, number]): Target =>
  ({ slug, layout: layout as FigmaLayout, map, frame, origin, prefix: 'E1',
     render: () => <FlashEmailBody doc={bodyDoc} i={0} /> });

const TARGETS: Target[] = [{
  slug: 'flash-hero', layout: flashHero as unknown as FigmaLayout, map: FLASH_HERO_FIGMA,
  prefix: heroAsset.id, render: () => <Flash asset={heroAsset} />,
}, {
  slug: 'flash-email-hero', layout: flashEmailHero as unknown as FigmaLayout, map: FLASH_EMAIL_FIGMA,
  prefix: 'E1/flash-email', render: () => <FlashEmailHero doc={emailDoc} i={0} variant="launch" />,
}, {
  slug: 'flash-email-tomorrow', layout: flashEmailTomorrow as unknown as FigmaLayout, map: FLASH_EMAIL_TOMORROW_FIGMA,
  prefix: 'E1/flash-email', render: () => <FlashEmailHero doc={tomorrowDoc} i={0} variant="tomorrow" />,
}, {
  slug: 'flash-email-today', layout: flashEmailToday as unknown as FigmaLayout, map: { ...FLASH_EMAIL_TODAY_FIGMA,
    'strip/fill': '248:711272', 'brand/0': '248:711277', 'brand/1': '248:711275', 'brand/2': '248:711276', 'brand/3': '248:711274' },
  prefix: 'E1/flash-email', render: () => <FlashEmailHero doc={{ ...emailDoc, brief: { ...emailDoc.brief,
    duration: 'ENDS TODAY', brands: ['The North Face', 'Outdoor Research', 'Mountain Hardwear', 'Osprey'] } } as unknown as Doc}
    i={0} variant="today" />,
},
  { slug: 'flash-email-hero-band', layout: flashEmailHeroBand as unknown as FigmaLayout, origin: [0, 1029],
    map: { 'strip/fill': '248:711124', 'brand/0': '248:711129', 'brand/1': '248:711127', 'brand/2': '248:711128',
      'brand/3': '248:711126' },
    prefix: 'E1/flash-email', render: () => <FlashEmailHero doc={emailDoc} i={0} variant="launch" /> },
  bodyTarget('flash-body-categories', bodyCategories, 'flash-body-categories', { 's0/head': '248:711244',
    's0/t0/name': '248:711189', 's0/t1/name': '248:711229', 's0/t2/name': '248:711199', 's0/t3/name': '248:711208',
    's0/t4/name': '248:711218', 's0/t5/name': '248:711239',
    's0/t0/icon': '248:711185', 's0/t1/icon': '248:711225', 's0/t2/icon': '248:711195', 's0/t3/icon': '248:711205',
    's0/t4/icon': '248:711214', 's0/t5/icon': '248:711235' }),
  bodyTarget('flash-body-heading', bodyHeading, 'flash-body-heading', { 's1/head': '248:711132' }),
  bodyTarget('flash-body-picks', bodyPicks, 'flash-body-picks', { 's1/product/0/photo': '248:711135',
    's1/product/1/photo': '248:711136', 's1/product/2/photo': '248:711139', 's1/product/3/photo': '248:711140' },
    [(1200 - 924.27) / 2, 0]),
  bodyTarget('flash-body-picks-cta', bodyPicksCta, 'flash-body-picks-cta', { 's1/cta': '248:711143' }),
  bodyTarget('flash-body-deal-left', bodyDealLeft, 'flash-body-deal-left', { 's2/t0/upto': '248:711161',
    's2/t0/pct': '248:711158', 's2/t0/name': '248:711155', 's2/t0/cta': '248:711160', 's2/t0/pic': '248:711145' }),
  bodyTarget('flash-body-deal-right', bodyDealRight, 'flash-body-deal-right', { 's2/t1/upto': '248:711177',
    's2/t1/pct': '248:711174', 's2/t1/name': '248:711171', 's2/t1/cta': '248:711176', 's2/t1/pic': '248:711163' }),
  socialTarget('1x1', flashSocial1x1, [1080, 1080]),
  socialTarget('4x5', flashSocial4x5, [1080, 1350]),
  socialTarget('9x16', flashSocial9x16, [1080, 1920]),
];

createRoot(document.getElementById("root")!).render(<>
  {TARGETS.map(t => <Check key={t.slug} t={t} total={TARGETS.length} />)}
</>);
