/** Talking to the connector. Vite proxies /ai to it, so there is no origin,
 *  no key and nothing to configure -- if the server is not running the calls
 *  fail and the panel says so. */
import type { AiParse, Verdict, Health } from './types';

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(path, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({ error: `${r.status} ${r.statusText}` }));
  if (!r.ok) throw new Error(j.error ?? `${r.status}`);
  return j as T;
}

export const health = (): Promise<Health> =>
  fetch('/ai/health').then(r => r.json())
    .catch(() => ({ claude: null, chrome: null }));

export const readBriefWithAi = (text: string) =>
  post<{ parse: AiParse; ms: number }>('/ai/brief', { text });

/** The judge photographs the studio's own `?shot=` view, so what it looks at
 *  is the same render the designer is looking at -- same CSS, same masks,
 *  same fonts -- rather than a second drawing of it.
 *
 *  It is pointed at the session rather than at the template, so the shot
 *  carries the designer's own edits. A verdict on the untouched sheet would be
 *  a verdict on work nobody is looking at any more. */
export const judge = (a: { id: string; format: string; label: string; size: [number, number] },
                      session: string) =>
  post<{ verdict: Verdict; png: string; ms: number }>('/ai/judge', {
    url: `${location.origin}/?shot=${encodeURIComponent(a.id)}&s=${encodeURIComponent(session)}`,
    width: a.size[0], height: a.size[1],
    what: `${a.format.replace(/-/g, ' ')} (${a.label}), ${a.size[0]}x${a.size[1]}px`,
    name: a.id,
  });
