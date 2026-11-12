/** A product cut out of its flat background (key.ts, on this machine), stored
 *  in the file store: a cut-out layer's picture, or a photo slot's. Each
 *  source keyed once a session. A picture with no flat background to key (a
 *  lifestyle photo) is kept as it is. */
import { keyOut } from '../gif/key';

const done = new Map<string, Promise<string>>();

const store = (body: Blob) => fetch('/api/gif/file', { method: 'POST', body })
  .then(r => r.ok ? r.json() as Promise<{ src: string }> : r.json().then(e => { throw new Error(e.error ?? r.statusText); }))
  .then(r => r.src);

/** Work still under way on this page -- a cut-out being made, a photo being placed round its subject:
 *  the export waits for none (server/shot.ts SETTLED), or it photographs a slot half done. */
export const pending = (by: number) => { const w = globalThis as { __cutting?: number }; w.__cutting = (w.__cutting ?? 0) + by; };

/** The cut-out's address, or the picture's own when it can't be cut out. */
export function cutOut(src: string): Promise<string> {
  if (!done.has(src)) {
    pending(1);
    done.set(src, keyOut(src).then(store).catch(() => src).finally(() => pending(-1)));
  }
  return done.get(src)!;
}
