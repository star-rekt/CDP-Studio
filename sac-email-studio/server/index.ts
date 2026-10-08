/** The AI connector: `claude -p` behind three HTTP routes, and nothing else.
 *
 *  Deliberately thin. The studio already holds the deterministic brief parser,
 *  the sheet and the renderer, so putting the reconciliation here would mean a
 *  second copy of all three -- which is the mistake this repo has already paid
 *  for once. The server runs the model and hands back what it said. Deciding
 *  whether to believe it happens in the app, next to the parser that
 *  disagrees.
 *
 *  No dependencies: Node 24 runs TypeScript as it stands and serves HTTP on
 *  its own, so the connector adds nothing to install.
 *
 *    GET  /ai/health          is claude on PATH, is there a browser to shoot with
 *    POST /ai/brief   {text}  the brief, read as intent
 *    POST /ai/judge   {url,width,height,what}  a PNG of that view, and a verdict on it
 *    GET  /ai/shot/<name>.png the PNG the judge was looking at
 *
 *  It also keeps the sessions, which are not an AI job but do need a disk the
 *  browser does not have:
 *
 *    GET    /api/sessions      every campaign on disk, newest first
 *    GET    /api/sessions/:id  one sheet
 *    PUT    /api/sessions/:id  save it
 *    DELETE /api/sessions/:id
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { execFile } from 'node:child_process';
import { ask, firstJson } from './claude.ts';
import { shoot, chrome, SHOTS } from './shot.ts';
import { PARSE, JUDGE } from './prompts.ts';
import * as sessions from './sessions.ts';

const PORT = Number(process.env.SAC_AI_PORT ?? 5179);

const body = (req: import('node:http').IncomingMessage) => new Promise<string>((res, rej) => {
  let s = '';
  req.on('data', c => { s += c; if (s.length > 4_000_000) { rej(new Error('too large')); req.destroy(); } });
  req.on('end', () => res(s));
  req.on('error', rej);
});

const claudeVersion = () => new Promise<string | null>(res =>
  execFile('claude', ['--version'], { timeout: 10_000 },
    (e, out) => res(e ? null : out.trim())));

/** A screenshot name that cannot escape the shots directory, derived from the
 *  asset id so re-judging the same asset overwrites rather than piles up. */
const safeName = (s: string) => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 80) || 'shot';

createServer(async (req, res) => {
  const send = (code: number, data: unknown) => {
    res.writeHead(code, { 'content-type': 'application/json',
                          'access-control-allow-origin': '*',
                          'access-control-allow-headers': 'content-type' });
    res.end(JSON.stringify(data));
  };

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': '*',
                         'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
                         'access-control-allow-headers': 'content-type' });
    return res.end();
  }

  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  try {
    if (url.pathname === '/ai/health')
      return send(200, { claude: await claudeVersion(), chrome: chrome() });

    if (url.pathname.startsWith('/ai/shot/')) {
      const file = join(SHOTS, normalize(url.pathname.slice('/ai/shot/'.length)).replace(/^(\.\.[/\\])+/, ''));
      if (!file.startsWith(SHOTS)) return send(403, { error: 'outside the shots directory' });
      const png = await readFile(file).catch(() => null);
      if (!png) return send(404, { error: 'no such shot' });
      res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'no-store',
                           'access-control-allow-origin': '*' });
      return res.end(png);
    }

    if (url.pathname === '/api/sessions' && req.method === 'GET')
      return send(200, { sessions: await sessions.list() });

    if (url.pathname.startsWith('/api/sessions/')) {
      const id = decodeURIComponent(url.pathname.slice('/api/sessions/'.length));
      if (!sessions.legal(id)) return send(400, { error: `not a session id: ${id}` });

      if (req.method === 'GET') {
        const sheet = await sessions.get(id);
        return sheet ? send(200, { sheet }) : send(404, { error: `no session ${id}` });
      }
      if (req.method === 'PUT') {
        const sheet = JSON.parse(await body(req));
        // The id in the path is the one that counts, so a sheet cannot be
        // saved over a different session by carrying the wrong id inside.
        await sessions.put(id, { ...sheet, id });
        return send(200, { ok: true, id });
      }
      if (req.method === 'DELETE')
        return send(200, { ok: await sessions.remove(id) });
    }

    if (url.pathname === '/ai/brief' && req.method === 'POST') {
      const { text } = JSON.parse(await body(req)) as { text?: string };
      if (!text?.trim()) return send(400, { error: 'no brief text' });
      // No tools at all: a brief is untrusted text and this call cannot act on
      // anything it says even if it asks to.
      const r = await ask(PARSE(text), '');
      if (!r.ok) return send(502, { error: r.error, ms: r.ms });
      const parse = firstJson(r.text);
      return parse
        ? send(200, { parse, ms: r.ms })
        : send(502, { error: 'Claude replied without JSON', raw: r.text.slice(0, 2000), ms: r.ms });
    }

    if (url.pathname === '/ai/judge' && req.method === 'POST') {
      const { url: target, width, height, what, name } =
        JSON.parse(await body(req)) as
        { url?: string; width?: number; height?: number; what?: string; name?: string };
      if (!target) return send(400, { error: 'no url to shoot' });

      const shot = await shoot(target, width ?? 1200, height ?? 900, safeName(name ?? what ?? 'asset'));
      if (!shot.ok) return send(502, { error: `screenshot failed: ${shot.error}`, ms: shot.ms });

      // `Read` and nothing else: the judge can open the PNG it was handed and
      // has no way to reach the rest of the machine.
      const r = await ask(JUDGE(shot.file, what ?? 'marketing asset'), 'Read');
      if (!r.ok) return send(502, { error: r.error, shot: shot.file, ms: shot.ms + r.ms });
      const verdict = firstJson(r.text);
      const png = `/ai/shot/${shot.file.split('/').pop()}`;
      return verdict
        ? send(200, { verdict, png, ms: shot.ms + r.ms })
        : send(502, { error: 'Claude replied without JSON', raw: r.text.slice(0, 2000), png, ms: shot.ms + r.ms });
    }

    return send(404, { error: `no route ${req.method} ${url.pathname}` });
  } catch (e) {
    return send(500, { error: e instanceof Error ? e.message : String(e) });
  }
}).listen(PORT, () => console.log(`sac-email-studio AI connector → http://localhost:${PORT}/ai/health`));
