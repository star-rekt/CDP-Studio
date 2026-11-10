/** Placement lab: every Bump lockup x a spread of Figma-gallery photos, each
 *  tile auto-placed exactly as the studio would, in its own throwaway edit
 *  state -- no session is ever read or written. For reviewing composition
 *  across the whole matrix in one screen, and for a headless regression run
 *  (window.__placementReport).
 *
 *    /lab.html            12 photos spread across the gallery
 *    /lab.html?n=20       more
 *    /lab.html?ids=3:2,3:9  exactly these gallery nodes */
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Ctx, EMPTY, FRESH_PIC, type Api, type Edits, type Pic } from '../../src/edit/store';
import type { SheetAsset } from '../../src/sheet/types';
import { BumpEmailHeader1 } from '../../src/render/templates/bump/EmailHeader1';
import { BumpEmailHero } from '../../src/render/templates/bump/EmailHero';
import { BumpEmailHeader3 } from '../../src/render/templates/bump/EmailHeader3';
import { BumpSocial1x1 } from '../../src/render/templates/bump/Social1x1';
import { BumpSocial4x5 } from '../../src/render/templates/bump/Social4x5';
import { BumpSocial9x16 } from '../../src/render/templates/bump/Social9x16';
import { BumpHero } from '../../src/render/templates/bump/Hero';
import { Flash } from '../../src/render/templates/flash/BoardHero';
import { FlashEmailHero } from '../../src/render/templates/flash/FlashEmail';
import { photoFor, type Doc } from '../../src/model/compose';

/** Just enough of a session for the Flash launch email, its send named after the tile's asset. */
const flashEmailDoc = (sendId: string) => ({ brief: { name: 'Flash Sale', type: 'flash-sale', percent: '70',
    duration: '3 DAYS ONLY', offer: 'Up to 70% off', code: 'ALPINE20', brands: [] },
  sends: [{ id: sendId, label: 'Email 1', photo: photoFor('hike', 0), sections: [{ kind: 'hero',
    design: 'Flash Sale', copy: '', cta: 'Shop Now', offer: 'Up to 70% off' }] }] }) as unknown as Doc;

type Lockup = { key: string; format: string; size: [number, number];
  render: (asset: SheetAsset) => React.ReactNode;
  /** The photo's id after the asset's, when it isn't plain `photo`. */
  photo?: string };
const LOCKUPS: Lockup[] = [
  { key: 'E1 header 1', format: 'email-hero', size: [1200, 826], render: a => <BumpEmailHeader1 asset={a} /> },
  { key: 'E2 email hero', format: 'email-hero', size: [1200, 1125], render: a => <BumpEmailHero asset={a} /> },
  { key: 'E3 header 3', format: 'email-hero', size: [1200, 929], render: a => <BumpEmailHeader3 asset={a} /> },
  { key: 'social 1x1', format: 'paid-social-1x1', size: [1080, 1080], render: a => <BumpSocial1x1 asset={a} /> },
  { key: 'social 4x5', format: 'paid-social-4x5', size: [1080, 1350], render: a => <BumpSocial4x5 asset={a} /> },
  { key: 'social 9x16', format: 'paid-social-9x16', size: [1080, 1920], render: a => <BumpSocial9x16 asset={a} /> },
  { key: 'hero desktop', format: 'hero-desktop', size: [1440, 920], render: a => <BumpHero asset={a} /> },
  { key: 'flash hero', format: 'hero-desktop', size: [1418, 906], render: a => <Flash asset={a} />,
    photo: 'background/photo' },
  { key: 'flash email 1', format: 'email-hero', size: [1200, 1155],
    render: a => <FlashEmailHero doc={flashEmailDoc(a.id)} i={0} variant="launch" />, photo: 'flash-email/photo' },
  { key: 'flash email 3', format: 'email-hero', size: [1200, 1295],
    render: a => <FlashEmailHero doc={flashEmailDoc(a.id)} i={0} variant="today" />, photo: 'flash-email/photo' },
];

const assetFor = (l: Lockup, n: number): SheetAsset => ({
  id: `${l.format}/lab${n}/base`, format: l.format, size: l.size, scope: {}, label: l.key,
  variant: 'base', media: { brands: ['the-north-face', 'patagonia', 'mountain-hardwear'] }, because: 'placement-lab',
  copy: { lead: 'EXTRA', offer: '20% OFF', code: 'CODE ALPINE20', marquee: 'OCTOBER 24–26', cta: 'Shop Now' },
});

type Report = { lockup: string; photo: string; clean?: boolean; tough?: boolean; zoom: number; card: number };
declare global { interface Window { __placementReport: Record<string, Report> } }
window.__placementReport = {};

/** One lockup with one photo, in its own edit state, auto-placed on mount. */
function Tile({ lockup, n, photo }: { lockup: Lockup; n: number; photo: { id: string; name: string } }) {
  const asset = useMemo(() => assetFor(lockup, n), [lockup, n]);
  const picId = `${asset.id}/${lockup.photo ?? 'photo'}`, copyId = `${asset.id}/copy`;
  const [edits, setEdits] = useState<Edits>(() => ({ ...EMPTY, pic: { [picId]: { ...FRESH_PIC,
    url: `/api/figma-gallery/full/${encodeURIComponent(photo.id)}`, auto: true } } }));
  const api: Api = useMemo(() => ({
    edits, mode: 'preview', selected: null, selectedGroup: [], library: [],
    select: () => {}, toggleGroup: () => {}, addToGroup: () => {}, setGroup: () => {}, clearGroup: () => {},
    setText: () => {},
    nudge: (id, dx, dy) => setEdits(e => ({ ...e, move: { ...e.move, [id]: { dx, dy } } })),
    resize: (id, scale) => setEdits(e => ({ ...e, size: { ...e.size, [id]: scale } })),
    setPic: (id, p: Partial<Pic>) => setEdits(e => ({ ...e, pic: { ...e.pic, [id]: { ...(e.pic[id] ?? FRESH_PIC), ...p } } })),
    setPaint: () => {}, reset: () => {}, resetAll: () => {},
    addLibrary: async () => { throw new Error('lab is read only'); }, retagLibrary: async () => {}, removeLibrary: async () => {},
    addGraphic: () => '', removeGraphic: () => {}, addCustomText: () => '', removeCustomText: () => {}, setCustomBackground: () => {},
  }), [edits]);
  const p = edits.pic[picId];
  const placed = p && p.autoFor !== undefined;
  useEffect(() => {
    if (!placed) return;
    window.__placementReport[`${lockup.key} · ${photo.name}`] = { lockup: lockup.key, photo: photo.name,
      clean: p.autoClean, tough: p.autoTough, zoom: +p.scale.toFixed(2), card: edits.size[copyId] ?? 1 };
  }, [placed, p, edits.size, copyId, lockup.key, photo.name]);
  const [w, h] = lockup.size;
  return <figure className="tile" data-placed={placed ? 'yes' : 'no'}>
    <div className="scaler" style={{ zoom: 260 / w, width: w, height: h }}>
      <Ctx.Provider value={api}>{lockup.render(asset)}</Ctx.Provider>
    </div>
    <figcaption>{!placed ? 'placing…' : `${p.autoTough ? 'TOUGH' : p.autoClean ? 'clean' : 'legs/gear'} · card ${
      Math.round((edits.size[copyId] ?? 1) * 100)}% · scale ${p.scale.toFixed(2)}`}</figcaption>
  </figure>;
}

function Lab() {
  const [photos, setPhotos] = useState<{ id: string; name: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    fetch('/api/figma-gallery').then(r => r.json()).then(({ items, error: e }) => {
      if (e) throw new Error(e);
      const ids = q.get('ids')?.split(',');
      const n = Number(q.get('n')) || 12;
      const step = Math.max(1, Math.floor(items.length / n));
      setPhotos(ids ? items.filter((i: { id: string }) => ids.includes(i.id))
        : items.filter((_: unknown, i: number) => i % step === 0).slice(0, n));
    }).catch(e => setError(String(e.message ?? e)));
  }, []);
  if (error) return <p>Figma gallery: {error}</p>;
  if (!photos) return <p>Loading the gallery…</p>;
  return <table className="lab">
    <thead><tr><th />{LOCKUPS.map(l => <th key={l.key}>{l.key}</th>)}</tr></thead>
    <tbody>{photos.map((photo, r) => <tr key={photo.id}>
      <th>{photo.name}</th>
      {LOCKUPS.map((l, c) => <td key={l.key}><Tile lockup={l} n={r * LOCKUPS.length + c} photo={photo} /></td>)}
    </tr>)}</tbody>
  </table>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><Lab /></StrictMode>);
