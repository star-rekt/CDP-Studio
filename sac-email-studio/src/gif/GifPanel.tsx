/** A GIF slot's controls, as the gif-lab has them: its look (Shuffle, or the
 *  motion and the framing picked by hand), Remove background for all its
 *  images, its timing, and its images, each cut-out with its own shadow. */
import { useRef, useState } from 'react';
import { useEdits } from '../edit/store';
import { byKind } from '../model/media';
import { TRANSITIONS } from '../../server/gif/transitions.mjs';
import { FRAMINGS, MOTIONS, lookName, lookOf, shuffle, withLook } from './looks';
import { keyOut } from './key';
import type { GifImage, GifRecipe } from './recipe';

/** A picture into the GIF store (server/gif/files.ts): the recipe keeps its URL, not its bytes. */
const store = (body: Blob) => fetch('/api/gif/file', { method: 'POST', body })
  .then(r => r.ok ? r.json() as Promise<{ src: string }> : r.json().then(e => { throw new Error(e.error ?? r.statusText); }))
  .then(r => r.src);

const SHADOWS: { id: NonNullable<GifImage['shadow']>; name: string }[] =
  [{ id: 'contact', name: 'Contact shadow' }, { id: 'drop', name: 'Drop shadow' }, { id: 'none', name: 'No shadow' }];

export function GifPanel({ id, gif }: { id: string; gif: GifRecipe }) {
  const api = useEdits();
  const file = useRef<HTMLInputElement>(null);
  // Keying in progress; an upload's failure.
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [motionId, framingId] = lookOf(gif);
  const set = (g: GifRecipe) => api.setGif(id, g);
  // Every change goes through the look, so a new or re-keyed image is framed as the others are.
  const framed = (images: GifImage[]) => set(withLook({ ...gif, images }, motionId, framingId));
  const setImage = (i: number, patch: Partial<GifImage>) => framed(gif.images.map((x, k) => k === i ? { ...x, ...patch } : x));
  const move = (i: number, by: number) => {
    const images = [...gif.images]; const [x] = images.splice(i, 1); images.splice(i + by, 0, x);
    set({ ...gif, images });
  };

  // Each image cut out (the colour key, key.ts, in the browser; the cut-out stored),
  // or left as shot where it has no flat background to key.
  const cutOut = async (images: GifImage[]) => {
    setBusy(true);
    const out: GifImage[] = [];
    for (const im of images) {
      if (im.source) { out.push(im); continue; }
      // A new cut-out starts with the default shadow (a photo shown as shot has none).
      try { out.push({ ...im, src: await store(await keyOut(im.src)), source: im.src, shadow: undefined }); }
      catch { out.push(im); }
    }
    setBusy(false);
    return out;
  };
  // Remove background is the whole GIF's: on, every image (and every one added) is cut out; off, back as shot.
  const removeBackground = async (on: boolean) => {
    const images = on ? await cutOut(gif.images) : gif.images.map(i => ({ ...i, src: i.source ?? i.src, source: undefined }));
    set(withLook({ ...gif, cutOut: on, images }, motionId, framingId));
  };
  const add = async (src: string) => framed([...gif.images, ...(gif.cutOut ? await cutOut([{ src }]) : [{ src }])]);
  // With Remove background on, an image that isn't a cut-out had no flat background to key.
  const unkeyed = gif.cutOut ? gif.images.filter(i => !i.source).length : 0;
  const motion = gif.motion ?? {};
  const timing = (k: 'hold' | 'move', lo: number, hi: number, name: string) => <label>
    <span>{name}<b>{(motion[k] ?? 0).toFixed(2)} s</b></span>
    <input type="range" min={lo} max={hi} step={0.05} value={motion[k] ?? 0}
      onChange={e => set({ ...gif, motion: { ...motion, [k]: Number(e.target.value) } })} />
  </label>;

  return <div className="gif-panel">
    <div className="st-row gif-look">
      <b>{lookName(gif.look) || 'Custom'}</b>
      <button className="gif-shuffle" onClick={() => set(shuffle(gif))}>Shuffle</button>
    </div>
    <div className="st-row">
      <select value={motionId} aria-label="Motion" onChange={e => set(withLook(gif, e.target.value, framingId))}>
        {MOTIONS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <select value={framingId} aria-label="Framing" onChange={e => set(withLook(gif, motionId, e.target.value))}>
        {FRAMINGS.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
    </div>
    <label className="gif-switch">
      <input type="checkbox" checked={!!gif.cutOut} disabled={busy} onChange={e => void removeBackground(e.target.checked)} />
      {busy ? 'Removing backgrounds…' : 'Remove background'}
    </label>
    {unkeyed > 0 && !busy && <p className="muted">{unkeyed === 1 ? 'One image has' : `${unkeyed} images have`} no flat
      background to remove (only a plain one, like a product shot on white, can be): kept as shot.</p>}
    <div className="st-row">
      <select value={motion.transition ?? 'slide'} aria-label="Transition"
        onChange={e => set({ ...gif, motion: { ...motion, transition: e.target.value as typeof TRANSITIONS[number],
          ...(e.target.value === 'cut' ? { move: 0 } : motion.move ? {} : { move: 0.3 }) } })}>
        {TRANSITIONS.map(t => <option key={t} value={t}>{t}</option>)}
      </select>
      {(motion.transition === 'push' || motion.transition === 'slide') &&
        <select value={motion.direction ?? 'left'} aria-label="Direction"
          onChange={e => set({ ...gif, motion: { ...motion, direction: e.target.value as 'left' } })}>
          {['left', 'right', 'up', 'down'].map(d => <option key={d} value={d}>{d}</option>)}
        </select>}
    </div>
    {timing('hold', 0.3, 4, 'Hold')}
    {motion.transition !== 'cut' && timing('move', 0.1, 1.5, 'Move')}

    <h4>Images · {gif.images.length}</h4>
    <ol className="gif-images">
      {gif.images.map((im, i) => <li key={i}>
        <div className="st-row">
          <img src={im.src} alt="" className={im.source ? 'cut' : undefined} />
          <button disabled={i === 0} onClick={() => move(i, -1)} aria-label="Earlier">▲</button>
          <button disabled={i === gif.images.length - 1} onClick={() => move(i, 1)} aria-label="Later">▼</button>
          <button disabled={gif.images.length < 2} aria-label="Remove"
            onClick={() => set({ ...gif, images: gif.images.filter((_, k) => k !== i) })}>✕</button>
        </div>
        {/* A cut-out's own shadow, and how strong it is. */}
        {im.source && <div className="st-row gif-shadow">
          <select value={im.shadow ?? 'contact'} aria-label="Shadow"
            onChange={e => setImage(i, { shadow: e.target.value as GifImage['shadow'] })}>
            {SHADOWS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {(im.shadow ?? 'contact') !== 'none' && <input type="range" min={0} max={1} step={0.05}
            value={im.shadowOpts?.opacity ?? 0.45} aria-label="Shadow strength" title="Shadow strength"
            onChange={e => setImage(i, { shadowOpts: { ...im.shadowOpts, opacity: Number(e.target.value) } })} />}
        </div>}
        {!im.source && gif.cutOut && !busy && <p className="muted">No flat background: kept as shot.</p>}
      </li>)}
    </ol>

    <h4>Add an image</h4>
    <ul className="lib photos">
      {byKind('photo').map(i => <li key={i.id}><button title={i.name} disabled={busy} onClick={() => void add(i.file)}>
        <img src={i.file} alt="" loading="lazy" /><span>{i.name}</span></button></li>)}
    </ul>
    <button onClick={() => file.current?.click()}>Upload an image…</button>
    <input ref={file} type="file" accept="image/png,image/jpeg" hidden onChange={e => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (f) void store(f).then(add, err => setSaid(err instanceof Error ? err.message : String(err)));
    }} />
    {said && <p className="muted">{said}</p>}
  </div>;
}
