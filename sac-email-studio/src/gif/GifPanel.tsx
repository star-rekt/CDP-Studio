/** A GIF slot's controls, as the gif-lab has them: its images, each with its
 *  own Remove background switch, the cut-outs' shadow, its look (Shuffle, or
 *  the motion and the framing picked by hand) and its timing. */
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
  [{ id: 'contact', name: 'Contact' }, { id: 'drop', name: 'Drop' }, { id: 'none', name: 'None' }];

export function GifPanel({ id, gif }: { id: string; gif: GifRecipe }) {
  const api = useEdits();
  const file = useRef<HTMLInputElement>(null);
  // Which image is being keyed, and why one couldn't be.
  const [busy, setBusy] = useState<number | null>(null);
  const [said, setSaid] = useState<{ at: number; text: string } | null>(null);
  const [motionId, framingId] = lookOf(gif);
  const set = (g: GifRecipe) => api.setGif(id, g);
  // Every change goes through the look, so a new or re-keyed image is framed as the others are.
  const framed = (images: GifImage[]) => set(withLook({ ...gif, images }, motionId, framingId));
  const add = (src: string) => framed([...gif.images, { src }]);
  const move = (i: number, by: number) => {
    const images = [...gif.images]; const [x] = images.splice(i, 1); images.splice(i + by, 0, x);
    set({ ...gif, images });
  };

  // The cut-outs' shadow: one for all of them, as in the gif-lab.
  const cutOuts = gif.images.filter(i => i.source);
  const shadow = cutOuts[0]?.shadow ?? 'contact';

  // Remove background: the colour key (key.ts) in the browser, the cut-out stored; off, the original back.
  const removeBackground = async (i: number, on: boolean) => {
    const im = gif.images[i];
    setSaid(null);
    if (!on) return framed(gif.images.map((x, k) => k === i ? { src: im.source ?? im.src } : x));
    setBusy(i);
    try {
      const src = await store(await keyOut(im.src));
      framed(gif.images.map((x, k) => k === i ? { src, source: im.src, shadow: shadow } : x));
    } catch (e) {
      setSaid({ at: i, text: e instanceof Error ? e.message : String(e) });
    }
    setBusy(null);
  };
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
        <label className="gif-key">
          <input type="checkbox" checked={!!im.source} disabled={busy !== null}
            onChange={e => void removeBackground(i, e.target.checked)} />
          {busy === i ? 'Removing background…' : 'Remove background'}
        </label>
        {said?.at === i && <p className="muted">{said.text === 'no flat background to key'
          ? 'This photo has no flat background to remove (only a plain one, like a product shot on white, can be).'
          : said.text}</p>}
      </li>)}
    </ol>
    {cutOuts.length > 0 && <label>
      <span>Shadow under cut-outs</span>
      <select value={shadow} onChange={e => framed(gif.images.map(x => x.source
        ? { ...x, shadow: e.target.value as GifImage['shadow'] } : x))}>
        {SHADOWS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </label>}

    <h4>Add an image</h4>
    <ul className="lib photos">
      {byKind('photo').map(i => <li key={i.id}><button title={i.name} onClick={() => add(i.file)}>
        <img src={i.file} alt="" loading="lazy" /><span>{i.name}</span></button></li>)}
    </ul>
    <button onClick={() => file.current?.click()}>Upload an image…</button>
    <input ref={file} type="file" accept="image/png,image/jpeg" hidden onChange={e => {
      const f = e.target.files?.[0]; e.target.value = '';
      if (f) void store(f).then(add, err => setSaid({ at: -1, text: err instanceof Error ? err.message : String(err) }));
    }} />
    {said?.at === -1 && <p className="muted">{said.text}</p>}
  </div>;
}
