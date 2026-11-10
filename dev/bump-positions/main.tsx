/** The Bump position check (npm run positions:bump, localhost:5182): each
 *  Bump template rendered with its board's own copy and compared, layer by
 *  layer, with its compiled Figma frame -- the same check as the Flash page
 *  on 5181 (dev/bump-preview/positions.html), shared in positionsCheck.tsx.
 *  Headless: npm run check:positions:bump. */
import { createRoot } from 'react-dom/client';
import type { SheetAsset } from '../../src/sheet/types';
import type { FigmaLayout } from '../../src/render/figma/layout';
import { Check, type Target } from '../bump-preview/positionsCheck';
import { BumpHero, BUMP_HERO_FIGMA } from '../../src/render/templates/bump/Hero';
import bumpHero from '../../src/data/figma/bump-hero.json';
import { BUMP_SOCIAL_FIGMA } from '../../src/render/templates/bump/Social';
import { BumpSocial1x1 } from '../../src/render/templates/bump/Social1x1';
import { BumpSocial4x5 } from '../../src/render/templates/bump/Social4x5';
import { BumpSocial9x16 } from '../../src/render/templates/bump/Social9x16';
import bumpSocial1x1 from '../../src/data/figma/bump-social-1x1.json';
import bumpSocial4x5 from '../../src/data/figma/bump-social-4x5.json';
import bumpSocial9x16 from '../../src/data/figma/bump-social-9x16.json';
import { BUMP_EMAIL_FIGMA } from '../../src/render/templates/bump/EmailSend';
import { BumpEmailHeader1 } from '../../src/render/templates/bump/EmailHeader1';
import { BumpEmailHero } from '../../src/render/templates/bump/EmailHero';
import { BumpEmailHeader3 } from '../../src/render/templates/bump/EmailHeader3';
import bumpEmail1 from '../../src/data/figma/bump-email-1.json';
import bumpEmail2 from '../../src/data/figma/bump-email-2.json';
import bumpEmail3 from '../../src/data/figma/bump-email-3.json';
import { BumpEmailBody1 } from '../../src/render/templates/bump/EmailBody1';
import { BumpEmailBody2 } from '../../src/render/templates/bump/EmailBody2';
import { BumpEmailBody3 } from '../../src/render/templates/bump/EmailBody3';
import bumpBody1 from '../../src/data/figma/bump-body-1.json';
import bumpBody2 from '../../src/data/figma/bump-body-2.json';
import bumpBody3 from '../../src/data/figma/bump-body-3.json';
import { Bump2Hero, BUMP2_HERO_FIGMA } from '../../src/render/templates/bump2/Hero';
import bump2Hero from '../../src/data/figma/bump2-hero.json';
import bump2HeroEnds from '../../src/data/figma/bump2-hero-ends.json';
import { BUMP2_SOCIAL_FIGMA } from '../../src/render/templates/bump2/Social';
import { BumpSocial1x1 as B2S1x1 } from '../../src/render/templates/bump2/BumpSocial1x1';
import { BumpSocial4x5 as B2S4x5 } from '../../src/render/templates/bump2/BumpSocial4x5';
import { BumpSocial9x16 as B2S9x16 } from '../../src/render/templates/bump2/BumpSocial9x16';
import bump2S1x1 from '../../src/data/figma/bump2-social-1x1.json';
import bump2S4x5 from '../../src/data/figma/bump2-social-4x5.json';
import bump2S9x16 from '../../src/data/figma/bump2-social-9x16.json';
import { Bump2EmailBody, type Design } from '../../src/render/templates/bump2/EmailBody';
import bump2Body1 from '../../src/data/figma/bump2-body-1.json';
import bump2Body2 from '../../src/data/figma/bump2-body-2.json';
import bump2Body3 from '../../src/data/figma/bump2-body-3.json';
import bump2Body4 from '../../src/data/figma/bump2-body-4.json';
import bump2Body5 from '../../src/data/figma/bump2-body-5.json';
// Bump 2's five designs' layers, found by the board's structure the way
// bump2/EmailBody.tsx finds them (generated once from the compiled frames).
import bump2BodyMaps from './bump2BodyMaps.json';
// Each body's layers, found by the board's structure the way EmailBody.tsx
// finds them (generated once from the compiled frames), and its nav's top.
import bodyMaps from './bodyMaps.json';

// The compiler saves each frame's Figma render under dev/bump-preview/figma.
const renders = import.meta.glob('../bump-preview/figma/*.png', { eager: true, query: '?url', import: 'default' }) as
  Record<string, string>;
const figmaSrc = (slug: string) => renders[`../bump-preview/figma/${slug}.png`];

const heroAsset: SheetAsset = { id: 'hero-desktop/positions/launch', format: 'hero-desktop', size: [1440, 920], scope: {},
  label: 'Bump hero desktop', variant: 'launch', media: {}, because: 'position-check',
  copy: { lead: 'EXTRA', offer: '20% OFF', code: 'AUTUMN20', marquee: '3 DAYS ONLY', cta: 'Shop Now' } };

/** A Bump paid social at one ratio, with its board's own copy. */
const social = (ratio: '1x1' | '4x5' | '9x16', layout: unknown, size: [number, number],
  Render: (p: { asset: SheetAsset }) => React.ReactNode): Target => {
  const asset: SheetAsset = { id: `paid-social-${ratio}/positions/base`, format: `paid-social-${ratio}`, size,
    scope: {}, label: `Bump social ${ratio}`, variant: 'base', media: {}, because: 'position-check',
    copy: { lead: 'EXTRA', offer: '20% OFF', code: 'AUTUMN20', cta: 'Shop Now' } };
  return { slug: `bump-social-${ratio}`, layout: layout as FigmaLayout, map: BUMP_SOCIAL_FIGMA[ratio],
    prefix: asset.id, render: () => <Render asset={asset} /> };
};

/** A Bump email send's hero, with its board's own copy. */
const email = (send: 1 | 2 | 3, layout: unknown, height: number,
  Render: (p: { asset: SheetAsset }) => React.ReactNode): Target => {
  const asset: SheetAsset = { id: `email-hero/positions/send-${send}`, format: 'email-hero', size: [1200, height],
    scope: {}, label: `Bump email ${send}`, variant: `send-${send}`, media: {}, because: 'position-check',
    copy: { lead: 'EXTRA', offer: '20% OFF', code: 'AUTUMN20', cta: 'Shop Now', marquee: '3 DAYS ONLY' } };
  return { slug: `bump-email-${send}`, layout: layout as FigmaLayout, map: BUMP_EMAIL_FIGMA[send],
    prefix: asset.id, render: () => <Render asset={asset} /> };
};

/** A Bump email body with its send's hero, measured from its nav down (the
 *  board's metadata block above it isn't drawn). */
const body = (send: 1 | 2 | 3, layout: unknown, height: number,
  Hero: (p: { asset: SheetAsset }) => React.ReactNode,
  Render: (p: { asset: SheetAsset; hero?: React.ReactNode }) => React.ReactNode): Target => {
  const asset: SheetAsset = { id: `email-body/positions/send-${send}`, format: 'email-body', size: [1200, 6000],
    scope: {}, label: `Bump body ${send}`, variant: `send-${send}`, media: {}, because: 'position-check',
    copy: { lead: 'EXTRA', offer: '20% OFF', code: 'AUTUMN20', cta: 'Shop Now', marquee: '3 DAYS ONLY' } };
  const hero: SheetAsset = { ...asset, id: `email-hero/positions/send-${send}`, format: 'email-hero', size: [1200, height] };
  const m = (bodyMaps as Record<string, { map: Record<string, string>; navY: number }>)[send];
  return { slug: `bump-body-${send}`, layout: layout as FigmaLayout, map: m.map, prefix: asset.id, origin: [0, -m.navY],
    render: () => <Render asset={asset} hero={<Hero asset={hero} />} /> };
};

/** Bump 2's hero desktop in one phase, with its board's own copy. */
const bump2 = (phase: 'launch' | 'ends', layout: unknown,
  Render: (p: { asset: SheetAsset }) => React.ReactNode): Target => {
  const asset: SheetAsset = { id: `hero-desktop/positions/bump2-${phase}`, format: 'hero-desktop', size: [1440, 920],
    scope: phase === 'ends' ? { phase: 'Ends Today' } : {}, label: `Bump 2 hero ${phase}`, variant: 'base', media: {},
    because: 'position-check', copy: { offer: 'EXTRA 20% OFF', code: 'CHILLY20', cta: 'Shop Now',
      marquee: phase === 'ends' ? 'ENDS TODAY' : '4 DAYS ONLY' } };
  return { slug: `bump2-hero${phase === 'ends' ? '-ends' : ''}`, layout: layout as FigmaLayout,
    map: BUMP2_HERO_FIGMA[phase], prefix: asset.id, render: () => <Render asset={asset} /> };
};

/** A Bump 2 paid social at one ratio, with its board's own copy. */
const social2 = (ratio: '1x1' | '4x5' | '9x16', layout: unknown, size: [number, number],
  Render: (p: { asset: SheetAsset }) => React.ReactNode): Target => {
  const asset: SheetAsset = { id: `paid-social-${ratio}/positions/bump2`, format: `paid-social-${ratio}`, size,
    scope: {}, label: `Bump 2 social ${ratio}`, variant: 'base', media: {}, because: 'position-check',
    copy: { lead: 'EXTRA', offer: '20% OFF', code: 'CHILLY20', cta: 'Shop Now', marquee: '4 DAYS ONLY' } };
  return { slug: `bump2-social-${ratio}`, layout: layout as FigmaLayout, map: BUMP2_SOCIAL_FIGMA[ratio],
    prefix: asset.id, render: () => <Render asset={asset} /> };
};

/** A Bump 2 email design, whole (inbox lines to footer), with its board's own copy. */
const body2 = (design: Design, layout: unknown): Target => {
  const asset: SheetAsset = { id: `email-body/positions/bump2-${design}`, format: 'email-body', size: [1200, 7000],
    scope: {}, label: `Bump 2 email ${design}`, variant: `design-${design}`, media: {}, because: 'position-check',
    copy: { lead: 'EXTRA', offer: '20% OFF', code: 'CHILLY20', cta: 'Shop Now' } };
  return { slug: `bump2-body-${design}`, layout: layout as FigmaLayout,
    map: (bump2BodyMaps as Record<string, Record<string, string>>)[design], prefix: asset.id,
    render: () => <Bump2EmailBody asset={asset} design={design} /> };
};

const TARGETS: Target[] = [
  { slug: 'bump-hero', layout: bumpHero as unknown as FigmaLayout, map: BUMP_HERO_FIGMA, prefix: heroAsset.id,
    render: () => <BumpHero asset={heroAsset} /> },
  social('1x1', bumpSocial1x1, [1080, 1080], BumpSocial1x1),
  social('4x5', bumpSocial4x5, [1080, 1350], BumpSocial4x5),
  social('9x16', bumpSocial9x16, [1080, 1920], BumpSocial9x16),
  email(1, bumpEmail1, 826, BumpEmailHeader1),
  email(2, bumpEmail2, 1125, BumpEmailHero),
  email(3, bumpEmail3, 929, BumpEmailHeader3),
  body(1, bumpBody1, 826, BumpEmailHeader1, BumpEmailBody1),
  body(2, bumpBody2, 1125, BumpEmailHero, BumpEmailBody2),
  body(3, bumpBody3, 929, BumpEmailHeader3, BumpEmailBody3),
  bump2('launch', bump2Hero, Bump2Hero),
  bump2('ends', bump2HeroEnds, Bump2Hero),
  social2('1x1', bump2S1x1, [1080, 1080], B2S1x1),
  social2('4x5', bump2S4x5, [1080, 1350], B2S4x5),
  social2('9x16', bump2S9x16, [1080, 1920], B2S9x16),
  body2(1, bump2Body1), body2(2, bump2Body2), body2(3, bump2Body3), body2(4, bump2Body4), body2(5, bump2Body5),
];

createRoot(document.getElementById('root')!).render(<>
  {TARGETS.map(t => <Check key={t.slug} t={t} total={TARGETS.length} figmaSrc={figmaSrc} />)}
</>);
