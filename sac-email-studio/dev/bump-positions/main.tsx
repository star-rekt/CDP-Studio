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

// The compiler saves each frame's Figma render under dev/bump-preview/figma.
const renders = import.meta.glob('../bump-preview/figma/*.png', { eager: true, query: '?url', import: 'default' }) as
  Record<string, string>;
const figmaSrc = (slug: string) => renders[`../bump-preview/figma/${slug}.png`];

const heroAsset: SheetAsset = { id: 'hero-desktop/positions/launch', format: 'hero-desktop', size: [1440, 920], scope: {},
  label: 'Bump hero desktop', variant: 'launch', media: {}, because: 'position-check',
  copy: { lead: 'EXTRA', offer: '20% OFF', code: 'AUTUMN20', marquee: '3 DAYS ONLY', cta: 'Shop Now' } };

const TARGETS: Target[] = [
  { slug: 'bump-hero', layout: bumpHero as unknown as FigmaLayout, map: BUMP_HERO_FIGMA, prefix: heroAsset.id,
    render: () => <BumpHero asset={heroAsset} /> },
];

createRoot(document.getElementById('root')!).render(<>
  {TARGETS.map(t => <Check key={t.slug} t={t} total={TARGETS.length} figmaSrc={figmaSrc} />)}
</>);
