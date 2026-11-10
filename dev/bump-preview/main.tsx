/** Bump 2 (sc26_bump2) only, one asset at a time under review. Other
 *  templates' gallery entries live in git history -- not shown here while
 *  Bump 2 is under review, so this stays one template, not a mess of
 *  unrelated ones. Add this round's asset to ENTRIES, review it, move on. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Ctx, EMPTY, type Api } from '../../src/edit/store';
import type { SheetAsset } from '../../src/sheet/types';
import { BumpSocial1x1 as Bump2Social1x1 } from '../../src/render/templates/bump2/BumpSocial1x1';
import { BumpSocial4x5 as Bump2Social4x5 } from '../../src/render/templates/bump2/BumpSocial4x5';
import { BumpSocial9x16 as Bump2Social9x16 } from '../../src/render/templates/bump2/BumpSocial9x16';
import { templateById } from '../../src/templates/registry';

const previewApi: Api = {
  edits: EMPTY, mode: 'preview', selected: null, selectedGroup: [], library: [],
  select: () => {}, toggleGroup: () => {}, addToGroup: () => {}, setGroup: () => {}, clearGroup: () => {},
  setText: () => {}, nudge: () => {}, resize: () => {},
  setPic: () => {}, setPaint: () => {}, reset: () => {}, resetAll: () => {},
  addLibrary: async () => { throw new Error('preview is read only'); },
  retagLibrary: async () => {}, removeLibrary: async () => {},
  addGraphic: () => '', removeGraphic: () => {},
  addCustomText: () => '', removeCustomText: () => {}, setCustomBackground: () => {},
};

const mockAsset = (format: string, size: [number, number],
  copy?: Partial<SheetAsset['copy']>, scope?: Partial<SheetAsset['scope']>): SheetAsset => ({
  id: `${format}/all/launch/base`, format, size, scope: scope ?? {}, label: format,
  variant: 'base', media: { brands: ['the-north-face', 'patagonia', 'mountain-hardwear'] },
  because: 'bump-preview',
  copy: { lead: 'EXTRA', offer: '20% OFF', code: 'CODE AUTUMN20',
    marquee: '3 DAYS ONLY', cta: 'Shop Now', dates: '9/3–9/6', ...copy },
});

// Bump 2's own registered geometry -- real measured sizes, not guessed ones,
// so this gallery matches what `npm run check:boards` actually renders.
const BUMP2 = templateById('sc26_bump2')!;
const sizeOf = (format: string): [number, number] =>
  BUMP2.formats.find(f => f.format === format)!.size;

const ENTRIES: { label: string; node: React.ReactNode }[] = [
  { label: 'paid-social-1x1', node: <Bump2Social1x1
      asset={mockAsset('paid-social-1x1', sizeOf('paid-social-1x1'), { eyebrow: '4 DAYS ONLY', code: 'CHILLY20' })} /> },
  { label: 'paid-social-4x5', node: <Bump2Social4x5
      asset={mockAsset('paid-social-4x5', sizeOf('paid-social-4x5'), { eyebrow: '4 DAYS ONLY', code: 'CHILLY20' })} /> },
  { label: 'paid-social-9x16', node: <Bump2Social9x16
      asset={mockAsset('paid-social-9x16', sizeOf('paid-social-9x16'), { eyebrow: '4 DAYS ONLY', code: 'CHILLY20' })} /> },
];

function Gallery() {
  return <div className="gallery">
    {ENTRIES.map(({ label, node }) => (
      <div className="entry" key={label}>
        <h2>{label}</h2>
        <div className="frame">{node}</div>
      </div>
    ))}
  </div>;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Ctx.Provider value={previewApi}><Gallery /></Ctx.Provider>
  </StrictMode>);
