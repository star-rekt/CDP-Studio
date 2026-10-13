/** A media placeholder: a logo, a mark, a texture — anything the library fills.
 *
 *  It rides the same `pic` edit the photograph already uses rather than
 *  inventing a second mechanism. That edit is proven end to end: it saves into
 *  the session, survives a reload, is read by the layer walk and reaches the
 *  Figma plugin. A parallel "which logo" store would have to earn all of that
 *  again, and would drift.
 *
 *  Still one <img>. The layer walk, the SVG route and the review all walk this
 *  exact DOM, and the Figma plugin indexes a frame's children positionally, so
 *  a wrapper here would be felt four files away.
 */
import { useRef } from 'react';
import { useEdits, picOf, sizeOf } from './store';
import { Swatches, SizeRow } from './Controls';
import { offeredFor, isMediaSlot, byKind, LIBRARY, PHOTOS, type Item } from '../model/media';

export function Media({ id, src, alt, style, title }: {
  id: string;
  /** What the template puts here before anyone changes it. */
  src: string;
  alt?: string;
  style?: React.CSSProperties;
  title?: string;
}) {
  const api = useEdits();
  const on = api.mode === 'edit';
  // The caller sizes the slot; the designer scales it. Both are numbers in a
  // style object, so this multiplies rather than stacking a transform —
  // transform: scale() would grow it from the middle and push it out of the
  // row it sits in.
  const sc = sizeOf(api.edits, id);
  const sized = sc === 1 ? style : {
    ...style,
    width: typeof style?.width === 'number' ? style.width * sc : style?.width,
    height: typeof style?.height === 'number' ? style.height * sc : style?.height,
  };
  return (
    <img
      data-id={id}
      src={picOf(api.edits, id).url || src}
      alt={alt ?? ''}
      draggable={false}
      className={'pic media' + (on ? ' on' : '') + (api.selected === id ? ' picked' : '')}
      style={sized}
      title={on ? (title ?? 'Click to replace from the library') : undefined}
      onClick={e => { if (!on) return; e.stopPropagation(); api.select(id); }}
    />
  );
}

/** The file a media slot is actually showing, for slots that are not an <img>
 *  — a CSS mask or a background. Same edit, read directly. */
export const mediaSrc = (edits: Parameters<typeof picOf>[0], id: string, fallback: string) =>
  picOf(edits, id).url || fallback;


/** Read an upload as a data URL, not an object URL.
 *
 *  URL.createObjectURL hands back a blob: reference that lives and dies with
 *  the document. It was written into the session, so a campaign saved after an
 *  upload held a pointer to nothing; and the exporter resolves a src against
 *  public/, so a blob: src found no file and the picture was dropped from the
 *  bundle without a word. The bytes travel with the edit now.
 */
export const asDataUrl = (f: File) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result));
  r.onerror = () => no(r.error ?? new Error('could not read that file'));
  r.readAsDataURL(f);
});

/** Roughly 1.5MB of file, which is about 2MB once base64 puts a third on top.
 *  Past that a session stops being a document and starts being a photo album. */
export const UPLOAD_CAP = 1_500_000;

/** The selected slot's own controls — how big, what colour, and back to the
 *  template. The LIBRARY is a separate section with its own button; browsing
 *  what could go in a slot and adjusting what is already in it are two
 *  different jobs and they were sharing one panel. */
export function MediaControls({ id }: { id: string }) {
  const api = useEdits();
  const kind = offeredFor(id)[0]?.kind;
  const chosen = picOf(api.edits, id).url;
  const item = LIBRARY.find(i => i.file === chosen);
  return (
    <>
      <h4>{kind === 'brand' ? 'Brand' : kind === 'mark' ? 'Graphic'
        : kind === 'product' ? 'Product image' : 'Logo'}</h4>
      <p className="muted">
        {chosen
          ? (item ? `${item.name}, from the library.` : 'An uploaded file.')
          : 'As the template chose it.'}
        {' '}Open <b>Library</b> to replace it.
      </p>
      <h4>Size</h4>
      <SizeRow id={id} />
      {kind === 'mark' && (
        <>
          <h4>Colour</h4>
          {/* A mark is a shape filled with a colour, so only the fill applies;
              a logo is artwork and recolouring it is not ours to do. */}
          <Swatches id={id} type={false} />
        </>
      )}
      {/* reset, not setPic({url: undefined}): merging an undefined left the
          record behind, so a campaign put back the way it started still
          counted the edit and still carried it in the session. */}
      <button onClick={() => api.reset(id)}>Back to what the template chose</button>
    </>
  );
}

/** The library. Its own section, because it is a place you go to look for
 *  something — not a control on whatever happens to be selected. */
export function LibraryPanel({ selected }: { selected: string | null }) {
  const api = useEdits();
  const file = useRef<HTMLInputElement>(null);
  const slot = selected && isMediaSlot(selected) ? selected : null;
  const chosen = slot ? picOf(api.edits, slot) : undefined;

  const take = async (f: File | undefined) => {
    if (!f || !slot) return;
    if (f.size > UPLOAD_CAP) {
      alert(`That file is ${(f.size / 1e6).toFixed(1)}MB. Keep it under 1.5MB — `
          + 'it travels inside the campaign file.');
      return;
    }
    api.setPic(slot, { url: await asDataUrl(f) });
  };

  const grid = (items: Item[], head: string) => items.length > 0 && (
    <section key={head}>
      <h4>{head}</h4>
      <ul className="lib">
        {items.map(i => (
          <li key={i.id} className={chosen?.url === i.file || chosen?.zone === i.id ? 'on' : ''}>
            <button title={i.note ? `${i.name} · ${i.note}` : i.name}
                    disabled={!slot}
                    onClick={() => slot && api.setPic(slot,
                      // A zone photograph is a crop-aware catalogue record;
                      // a reference-board photo is an exact file. Both must
                      // be selectable from the same library.
                      i.kind === 'photo' && PHOTOS.some(p => p.id === i.id)
                        ? { zone: i.id, url: undefined }
                        : { url: i.file, zone: undefined })}>
              <img src={i.file} alt="" loading="lazy" />
              <span>{i.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  if (!slot) return (
    <>
      <h4>Library</h4>
      <p className="muted">Pick a logo, a graphic or a picture on the artwork,
        then come back here to replace it.</p>
      {grid(byKind('brand'), `Brands · ${byKind('brand').length}`)}
      {grid(byKind('photo'), `Photographs · ${byKind('photo').length}`)}
      {grid(byKind('product'), `Products · ${byKind('product').length}`)}
      {grid(byKind('mark'), `Graphics · ${byKind('mark').length}`)}
      {grid(byKind('wordmark'), 'Wordmark')}
      {grid(byKind('social'), 'Social')}
      {grid(byKind('texture'), 'Textures')}
    </>
  );

  const offered = offeredFor(slot);
  return (
    <>
      <h4>Replacing</h4>
      <code>{slot}</code>
      {grid(offered, `${offered.length} to choose from`)}
      <h4>Or your own</h4>
      <button onClick={() => file.current?.click()}>Upload a file…</button>
      <input ref={file} type="file" accept="image/*,image/svg+xml" hidden
             onChange={e => { void take(e.target.files?.[0]); e.target.value = ''; }} />
      {chosen?.url && !LIBRARY.some(i => i.file === chosen.url) && (
        <p className="muted">Showing an uploaded file. It is saved inside this
          campaign and travels with the export.</p>
      )}
    </>
  );
}
