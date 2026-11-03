/** A GIF slot's controls, as the gif-lab has them: its images, its look
 *  (Shuffle, or the motion and the treatment picked by hand) and its timing. */
import { useRef } from 'react';
import { useEdits } from '../edit/store';
import { asDataUrl } from '../edit/Media';
import { byKind } from '../model/media';
import { TRANSITIONS } from '../../server/gif/transitions.mjs';
import { MOTIONS, TREATMENTS, lookName, shuffle, withLook } from './looks';
import type { GifRecipe } from './recipe';

export function GifPanel({ id, gif }: { id: string; gif: GifRecipe }) {
  const api = useEdits();
  const file = useRef<HTMLInputElement>(null);
  const set = (g: GifRecipe) => api.setGif(id, g);
  const [motionId, treatmentId] = (gif.look ?? '+').split('+');
  // A new image takes the GIF's current treatment, as its others have.
  const add = (src: string) => set(withLook({ ...gif, images: [...gif.images, { src }] },
    motionId || MOTIONS[0].id, treatmentId || TREATMENTS[0].id));
  const move = (i: number, by: number) => {
    const images = [...gif.images]; const [x] = images.splice(i, 1); images.splice(i + by, 0, x);
    set({ ...gif, images });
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
      <select value={motionId} aria-label="Motion"
        onChange={e => set(withLook(gif, e.target.value, treatmentId || TREATMENTS[0].id))}>
        {MOTIONS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
      </select>
      <select value={treatmentId} aria-label="Treatment"
        onChange={e => set(withLook(gif, motionId || MOTIONS[0].id, e.target.value))}>
        {TREATMENTS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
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
        <img src={im.src} alt="" />
        <button disabled={i === 0} onClick={() => move(i, -1)} aria-label="Earlier">▲</button>
        <button disabled={i === gif.images.length - 1} onClick={() => move(i, 1)} aria-label="Later">▼</button>
        <button disabled={gif.images.length < 2} aria-label="Remove"
          onClick={() => set({ ...gif, images: gif.images.filter((_, k) => k !== i) })}>✕</button>
      </li>)}
    </ol>
    <h4>Add an image</h4>
    <ul className="lib photos">
      {byKind('photo').map(i => <li key={i.id}><button title={i.name} onClick={() => add(i.file)}>
        <img src={i.file} alt="" loading="lazy" /><span>{i.name}</span></button></li>)}
    </ul>
    <button onClick={() => file.current?.click()}>Upload an image…</button>
    <input ref={file} type="file" accept="image/*" hidden onChange={e => {
      const f = e.target.files?.[0]; e.target.value = ''; if (f) void asDataUrl(f).then(add);
    }} />
  </div>;
}
