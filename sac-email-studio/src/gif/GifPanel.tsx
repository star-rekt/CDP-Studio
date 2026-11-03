/** A GIF slot's controls, as the gif-lab has them: its look (Shuffle, or the
 *  motion and the framing picked by hand), Remove background for all its
 *  images, its timing, and its images, each cut-out with its own shadow. The
 *  slot's GIF also has its place in the slot and what's behind it: nothing, a
 *  picture, or another GIF, edited with these same controls (`inner`). */
import { useEffect, useRef, useState } from 'react';
import { byKind } from '../model/media';
import { TRANSITIONS } from '../../server/gif/transitions.mjs';
import { FRAMINGS, MOTIONS, lookName, lookOf, shuffle, startGif, withLook } from './looks';
import { keyOut } from './key';
import { pauseOn, subjectOf, usePaused } from './focus';
import { WHOLE, type GifBox, type GifImage, type GifRecipe } from './recipe';

/** A picture into the GIF store (server/gif/files.ts): the recipe keeps its URL, not its bytes. */
const store = (body: Blob) => fetch('/api/gif/file', { method: 'POST', body })
  .then(r => r.ok ? r.json() as Promise<{ src: string }> : r.json().then(e => { throw new Error(e.error ?? r.statusText); }))
  .then(r => r.src);

const SHADOWS: { id: NonNullable<GifImage['shadow']>; name: string }[] =
  [{ id: 'contact', name: 'Contact shadow' }, { id: 'drop', name: 'Drop shadow' }, { id: 'none', name: 'No shadow' }];

/** `slot`: the slot's id (with "#behind" for the GIF behind), for pausing it on a picture. */
export function GifPanel({ slot, gif, onChange: set, inner }: { slot: string; gif: GifRecipe;
  onChange: (g: GifRecipe) => void; inner?: boolean }) {
  const file = useRef<HTMLInputElement>(null), behindFile = useRef<HTMLInputElement>(null);
  // Keying in progress; an upload's failure.
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [motionId, framingId] = lookOf(gif);
  const framing = usePaused(slot);
  // Leaving the panel lets the GIF play again.
  useEffect(() => () => pauseOn(null), []);
  // A picture without a focus gets its subject's (the photo's analysis, on-device, cached): new
  // ones, and the slot's own photo. Applied to the recipe as it is by then, not as it was.
  const latest = useRef({ gif, set }); latest.current = { gif, set };
  const unframed = gif.images.filter(i => !i.focus && !i.source).map(i => i.src).join('\n');
  useEffect(() => {
    if (!unframed) return;
    let live = true;
    void Promise.all(unframed.split('\n').map(async src => [src, await subjectOf(src)] as const)).then(found => {
      const at = new Map(found), { gif: g, set: save } = latest.current;
      if (live) save({ ...g, images: g.images.map(i => !i.focus && !i.source && at.has(i.src)
        ? { ...i, focus: at.get(i.src) ?? { x: 0.5, y: 0.5 } } : i) });
    });
    return () => { live = false; };
  }, [unframed]);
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
  // Its place in the slot, as a % typed in: kept inside the slot, never smaller than a tenth of it.
  const box = gif.box ?? WHOLE;
  const placeAt = (k: keyof GifBox, v: number) => {
    const b = { ...box, [k]: v };
    b.w = Math.min(1, Math.max(0.1, b.w)); b.h = Math.min(1, Math.max(0.1, b.h));
    b.x = Math.min(1 - b.w, Math.max(0, b.x)); b.y = Math.min(1 - b.h, Math.max(0, b.y));
    set({ ...gif, box: b });
  };
  const firstPhoto = byKind('photo')[0]?.file ?? '';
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
    {/* Pause on a picture to frame it by hand: drag on the asset to move it, scroll to zoom. */}
    <div className="st-row gif-play">
      <button aria-label="Previous picture" disabled={framing === undefined}
        onClick={() => pauseOn({ slot, image: (framing! + gif.images.length - 1) % gif.images.length })}>◀</button>
      <button className="gif-pause" onClick={() => pauseOn(framing === undefined ? { slot, image: 0 } : null)}>
        {framing === undefined ? '❚❚ Pause' : '▶ Play'}</button>
      <button aria-label="Next picture" disabled={framing === undefined}
        onClick={() => pauseOn({ slot, image: (framing! + 1) % gif.images.length })}>▶</button>
      <span className="muted">{framing === undefined ? 'Playing' : `Picture ${framing + 1} of ${gif.images.length}`}</span>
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

    {!inner && <>
      <h4>Place in the slot</h4>
      <div className="st-row gif-place">
        {(['x', 'y', 'w', 'h'] as const).map(k => <label key={k}><span>{k.toUpperCase()} %</span>
          <input type="number" min={0} max={100} step={1} value={Math.round(box[k] * 100)}
            onChange={e => placeAt(k, Number(e.target.value) / 100)} /></label>)}
      </div>
      <button disabled={!gif.box} onClick={() => set({ ...gif, box: undefined })}>Fill the slot</button>
      <p className="muted">Or drag the GIF on the asset, and a corner to size it.</p>

      <h4>Behind it</h4>
      <select value={gif.behind?.kind ?? 'none'} aria-label="Behind it" onChange={e => set({ ...gif,
        behind: e.target.value === 'image' ? { kind: 'image', src: firstPhoto }
          : e.target.value === 'gif' ? { kind: 'gif', gif: startGif([{ src: firstPhoto }]) } : undefined })}>
        <option value="none">Nothing: the design shows through</option>
        <option value="image">A picture</option>
        <option value="gif">Another GIF (loops on its own)</option>
      </select>
      {gif.behind?.kind === 'image' && <>
        <ul className="lib photos">
          {byKind('photo').map(i => <li key={i.id} className={gif.behind?.kind === 'image' && gif.behind.src === i.file ? 'on' : ''}>
            <button title={i.name} onClick={() => set({ ...gif, behind: { kind: 'image', src: i.file } })}>
              <img src={i.file} alt="" loading="lazy" /><span>{i.name}</span></button></li>)}
        </ul>
        <button onClick={() => behindFile.current?.click()}>Upload a picture…</button>
        <input ref={behindFile} type="file" accept="image/png,image/jpeg" hidden onChange={e => {
          const f = e.target.files?.[0]; e.target.value = '';
          if (f) void store(f).then(src => set({ ...gif, behind: { kind: 'image', src } }),
            err => setSaid(err instanceof Error ? err.message : String(err)));
        }} />
      </>}
      {gif.behind?.kind === 'gif' && <details open className="gif-behind">
        <summary>The GIF behind</summary>
        <GifPanel inner slot={`${slot}#behind`} gif={gif.behind.gif}
          onChange={g => set({ ...gif, behind: { kind: 'gif', gif: g } })} />
      </details>}
    </>}

    <h4>Images · {gif.images.length}</h4>
    <ol className="gif-images">
      {gif.images.map((im, i) => <li key={i}>
        <div className="st-row">
          <img src={im.src} alt="" className={im.source ? 'cut' : undefined} />
          {/* Framed by hand: the GIF holds on it, a drag on the asset moves it, the wheel zooms. */}
          <button className={framing === i ? 'on' : ''}
            onClick={() => pauseOn(framing === i ? null : { slot, image: i })}>{framing === i ? 'Done' : 'Frame'}</button>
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
        {framing === i && <div className="gif-frame-note">
          <p className="muted">Drag on the asset to move the picture{im.fit === 'cover' ? ' under its box' : ' in the GIF'};
            scroll to zoom.</p>
          <label><span>Zoom<b>{(im.zoom ?? 1).toFixed(2)}×</b></span>
            <input type="range" min={0.3} max={3} step={0.05} value={im.zoom ?? 1}
              onChange={e => setImage(i, { zoom: Number(e.target.value) })} /></label>
          {/* Back as it was: a cropped picture framed on its subject again, one shown whole centred. */}
          <button onClick={() => im.fit === 'cover'
            ? void subjectOf(im.src).then(f => setImage(i, { focus: f ?? { x: 0.5, y: 0.5 }, zoom: undefined, shift: undefined }))
            : setImage(i, { shift: undefined, zoom: undefined })}>Reset this picture</button>
        </div>}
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
