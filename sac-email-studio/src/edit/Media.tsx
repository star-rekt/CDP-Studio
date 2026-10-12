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
import { useEdits, picOf } from './store';
import { offeredFor, LIBRARY } from '../model/media';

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
  return (
    <img
      data-id={id}
      src={picOf(api.edits, id).url || src}
      alt={alt ?? ''}
      draggable={false}
      className={'pic media' + (on ? ' on' : '') + (api.selected === id ? ' picked' : '')}
      style={style}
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

/** What a selected media slot can be filled with. */
export function MediaPanel({ id }: { id: string }) {
  const api = useEdits();
  const file = useRef<HTMLInputElement>(null);
  const chosen = picOf(api.edits, id).url;
  const offered = offeredFor(id);
  const kind = offered[0]?.kind ?? 'media';

  const take = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > UPLOAD_CAP) {
      alert(`That file is ${(f.size / 1e6).toFixed(1)}MB. Keep it under 1.5MB — `
          + 'it travels inside the campaign file.');
      return;
    }
    api.setPic(id, { url: await asDataUrl(f) });
  };

  return (
    <>
      <h4>{kind === 'brand' ? 'Brand' : kind === 'mark' ? 'Graphic' : 'Logo'}</h4>
      <ul className="lib">
        {offered.map(i => (
          <li key={i.id} className={chosen === i.file ? 'on' : ''}>
            <button onClick={() => api.setPic(id, { url: i.file })} title={i.name}>
              <img src={i.file} alt="" />
              <span>{i.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <button onClick={() => file.current?.click()}>Upload one instead…</button>
      <input ref={file} type="file" accept="image/*,image/svg+xml" hidden
             onChange={e => { void take(e.target.files?.[0]); e.target.value = ''; }} />
      {chosen && !LIBRARY.some(i => i.file === chosen) && (
        <p className="muted">Showing an uploaded file. It is saved inside this
          campaign and travels with the export.</p>
      )}
      <button onClick={() => api.setPic(id, { url: undefined })}>
        Back to what the template chose
      </button>
    </>
  );
}
