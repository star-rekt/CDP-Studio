/** The Figma gallery: the pictures in a set of Figma files, one flat grid.
 *  It starts with the files the CDP templates were compiled from (their
 *  placeholder pictures), and any file can be added by its link.
 *
 *  Figma lists every image a file uses in one call (/files/:key/images), at
 *  its original size, so a file is scraped whole: each picture downloaded
 *  once, a ~240px thumbnail made (sips), and kept under DATA/figma-gallery/
 *  files/<key>. A file is scraped again only when its version changes.
 *  Logos, icons and strips are left out by their size and shape.
 *
 *  The token comes from FIGMA_TOKEN: in the desktop app, a .env in the app's settings folder
 *  (written by the studio's Figma token dialog, or the app menu's Figma Token…); in development,
 *  a gitignored .env in sac-email-studio/ or the workspace above it. The studio can save or
 *  remove it (saveToken / removeToken) but never reads it back -- only whether one is saved
 *  and its last four characters. Without one, only the gallery is off. */
import { readFile, writeFile, mkdir, rename, chmod, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { DATA, ROOT } from './paths.ts';

/** Where the token is saved: in the desktop app, its settings folder (the
 *  shell names it in SAC_STUDIO_ENV; an older shell doesn't, but its
 *  settings folder is always <app data>/SAC Studio) -- outside the content
 *  clone that updates replace, and never in a repo. In development,
 *  sac-email-studio/.env. */
const appData = () => process.platform === 'darwin' ? join(homedir(), 'Library', 'Application Support')
  : process.platform === 'win32' ? process.env.APPDATA ?? join(homedir(), 'AppData', 'Roaming')
  : process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config');
const envFile = () => process.env.SAC_STUDIO_ENV
  ?? (process.env.SAC_STUDIO_DESKTOP === '1' ? join(appData(), 'SAC Studio', '.env') : join(ROOT, '.env'));

// The saved .env, then sac-email-studio/.env, then the workspace's own .env
// one level up. Any may hold FIGMA_TOKEN=…, or just the bare figd_… token on
// a line of its own.
for (const file of [...new Set([envFile(), join(ROOT, '.env'), join(ROOT, '..', '.env')])]) {
  try { process.loadEnvFile(file); } catch { /* not there: FIGMA_TOKEN may come from the shell */ }
  if (!process.env.FIGMA_TOKEN && existsSync(file)) {
    const bare = readFileSync(file, 'utf8').split(/\r?\n/).map(l => l.trim()).find(l => /^figd_[\w-]+$/.test(l));
    if (bare) process.env.FIGMA_TOKEN = bare;
  }
}

const DIR = join(DATA, 'figma-gallery');
const SOURCES = join(DIR, 'sources.json');
const THUMB = 240;

export type Source = { key: string; name: string };
export type GalleryItem = { id: string; name: string; w: number; h: number };
type Scraped = { version: string; name: string; items: GalleryItem[] };

/** The CDP boards the templates were compiled from. */
const START: Source[] = [
  { key: 'DsjO8k1F6V8TlVRlTOPYpp', name: 'BC26_0377 Picture Organic' },
  { key: 'xNPucrwuCtBb08EGnj9oyZ', name: 'BC26_0394 Rossignol' },
  { key: 'ZZKkrRsq0jB9BuKC2Kcxvg', name: 'BC26_0400 Patagonia' },
  { key: 'uDK5kAghrXa082GSvIV3PB', name: 'BC26_0340 POC' },
  { key: 'JuqhP9UV4cA983FTRftsiG', name: 'BC26_0345 Cardiff' },
  { key: 'ZkUaL04Ik11hHEraogDiqH', name: 'MDF Template 2 (L.L.Bean)' },
];

export class NoToken extends Error {}

/** Whether a token is in use, and its last four characters -- never the token. */
export const tokenStatus = () => {
  const t = process.env.FIGMA_TOKEN?.trim();
  return { saved: !!t, tail: t ? t.slice(-4) : '' };
};

/** The .env's other lines, with FIGMA_TOKEN (or a bare token line) taken out. */
const othersIn = async (file: string) => (await readFile(file, 'utf8').catch(() => ''))
  .split(/\r?\n/).filter(l => l.trim() && !/^\s*FIGMA_TOKEN\s*=/.test(l) && !/^figd_[\w-]+$/.test(l.trim()));

/** Saves the token (owner-only), uses it at once, and asks Figma whose it is:
 *  a wrong one is still saved, but the studio says so. */
export async function saveToken(value: string) {
  const token = value.trim();
  if (!/^[\w-]{20,}$/.test(token)) return { saved: false, valid: false, message: 'That doesn\u2019t look like a Figma token (figd_…).' };
  const file = envFile();
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, [...await othersIn(file), `FIGMA_TOKEN=${token}`].join('\n') + '\n', { mode: 0o600 });
  await chmod(file, 0o600); // `mode` only applies to a new file
  process.env.FIGMA_TOKEN = token;
  const me = await fetch('https://api.figma.com/v1/me', { headers: { 'X-Figma-Token': token } })
    .then(r => r.ok ? r.json() as Promise<{ handle?: string; email?: string }> : null, () => undefined);
  if (me === undefined) return { saved: true, valid: null, message: 'Saved. Figma couldn\u2019t be reached to check it; it\u2019ll be used when you\u2019re online.' };
  if (!me) return { saved: true, valid: false, message: 'Saved, but Figma rejected it. Check the token and save again.' };
  return { saved: true, valid: true, message: `Saved: connected to Figma as ${me.handle || me.email}.` };
}

export async function removeToken() {
  const file = envFile(), others = await othersIn(file);
  if (existsSync(file)) await writeFile(file, others.length ? others.join('\n') + '\n' : '', { mode: 0o600 });
  delete process.env.FIGMA_TOKEN;
}

const token = () => {
  const t = process.env.FIGMA_TOKEN?.trim();
  if (!t) throw new NoToken('The Figma gallery needs a Figma token. The default library and your own uploads work without it.');
  return t;
};

export async function api<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.figma.com/v1${path}`, { headers: { 'X-Figma-Token': token() } });
  if (!res.ok) throw new Error(`Figma ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

export const validId = (id: string) => /^[0-9A-Za-z]{10,40}-[0-9a-f]{20,64}$/.test(id);

export async function save(path: string, data: Buffer | string) {
  await mkdir(join(path, '..'), { recursive: true });
  const pending = `${path}.${process.pid}.tmp`;
  await writeFile(pending, data);
  await rename(pending, path);
}

const run = promisify(execFile);
const filesOf = (key: string) => join(DIR, 'files', key);

/** A file's key from its link (design, file, proto or board), or as pasted. */
export const keyOf = (link: string) =>
  /figma\.com\/(?:design|file|proto|board)\/([0-9A-Za-z]{10,40})/.exec(link)?.[1]
  ?? (/^[0-9A-Za-z]{10,40}$/.test(link.trim()) ? link.trim() : null);

export async function sources(): Promise<Source[]> {
  return readFile(SOURCES, 'utf8').then(JSON.parse, () => START);
}

export async function addSource(link: string): Promise<Source[]> {
  const key = keyOf(link);
  if (!key) throw new Error('That isn’t a Figma file link');
  const now = await sources();
  if (now.some(x => x.key === key)) return now;
  const { name } = await api<{ name: string }>(`/files/${key}?depth=1`);
  const next = [...now, { key, name }];
  await save(SOURCES, JSON.stringify(next));
  checked.delete(key);
  return next;
}

export async function removeSource(key: string): Promise<Source[]> {
  const next = (await sources()).filter(x => x.key !== key);
  await save(SOURCES, JSON.stringify(next));
  return next;
}

const kindOf = (b: Buffer) => b[0] === 0x89 && b[1] === 0x50 ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : null;

/** One file's pictures, downloaded and thumbnailed (only what isn't kept already). */
async function scrape(key: string): Promise<Scraped> {
  const dir = filesOf(key), index = join(dir, 'index.json');
  const { version, name } = await api<{ version: string; name: string }>(`/files/${key}?depth=1`);
  const kept: Scraped | null = await readFile(index, 'utf8').then(JSON.parse, () => null);
  if (kept?.version === version) return kept;
  const { meta } = await api<{ meta: { images: Record<string, string> } }>(`/files/${key}/images`);
  const items: GalleryItem[] = [];
  const refs = Object.entries(meta.images ?? {});
  for (let i = 0; i < refs.length; i += 4) await Promise.all(refs.slice(i, i + 4).map(async ([ref, url]) => {
    if (!/^[0-9a-f]{20,64}$/.test(ref) || !url) return;
    const base = join(dir, ref);
    let full = ['png', 'jpg'].map(x => `${base}.${x}`).find(f => existsSync(f));
    if (!full) {
      const res = await fetch(url).catch(() => null);
      if (!res?.ok) return;
      let bytes = Buffer.from(await res.arrayBuffer());
      let ext = kindOf(bytes);
      if (!ext) {
        // GIF, WebP, TIFF: drawn to a PNG, the store's kind.
        const raw = `${base}.src`;
        await save(raw, bytes);
        await run('sips', ['-s', 'format', 'png', raw, '--out', `${base}.png`]).catch(() => null);
        await rm(raw, { force: true });
        if (!existsSync(`${base}.png`)) return;
        bytes = await readFile(`${base}.png`); ext = 'png';
      } else await save(`${base}.${ext}`, bytes);
      full = `${base}.${ext}`;
    }
    const size = await run('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', full]).then(r => r.stdout, () => '');
    const w = Number(/pixelWidth:\s*(\d+)/.exec(size)?.[1]), h = Number(/pixelHeight:\s*(\d+)/.exec(size)?.[1]);
    // A picture: big enough to fill a slot, and not a strip or a lockup.
    if (!w || !h || Math.min(w, h) < 400 || Math.max(w / h, h / w) > 3) { await rm(full, { force: true }); return; }
    if (!existsSync(`${base}.thumb.jpg`))
      await run('sips', ['-Z', String(THUMB), '-s', 'format', 'jpeg', full, '--out', `${base}.thumb.jpg`]).catch(() => null);
    items.push({ id: `${key}-${ref}`, name, w, h });
  }));
  const done = { version, name, items };
  await save(index, JSON.stringify(done));
  return done;
}

/** When each file's version was last checked, and what's being scraped. */
const checked = new Map<string, number>();
const scraping = new Map<string, Promise<Scraped>>();
const failed = new Map<string, string>();

/** Every kept picture now, and which files are still being scraped (started
 *  here, in the background, for files not checked in the last ten minutes). */
export async function list() {
  token();
  const all = await sources();
  const items: GalleryItem[] = [], refs = new Set<string>();
  for (const { key } of all) {
    const kept: Scraped | null = await readFile(join(filesOf(key), 'index.json'), 'utf8').then(JSON.parse, () => null);
    // The same picture in several files (Figma names a picture by its content) is shown once.
    for (const i of kept?.items ?? []) if (!refs.has(i.id.split('-')[1])) { refs.add(i.id.split('-')[1]); items.push(i); }
    if (!scraping.has(key) && Date.now() - (checked.get(key) ?? 0) > 10 * 60_000) {
      checked.set(key, Date.now());
      scraping.set(key, scrape(key).then(x => { failed.delete(key); return x; },
        e => { failed.set(key, e instanceof Error ? e.message : String(e)); throw e; })
        .finally(() => scraping.delete(key)));
      scraping.get(key)!.catch(() => {});
    }
  }
  return { items, sources: all, pending: [...scraping.keys()], failed: Object.fromEntries(failed) };
}

/** A picture's thumbnail or its original, with its type. */
export async function image(id: string, kind: 'thumb' | 'full'): Promise<{ bytes: Buffer; type: string } | null> {
  if (!validId(id)) return null;
  const [key, ref] = id.split('-');
  const base = join(filesOf(key), ref);
  const file = kind === 'thumb' ? `${base}.thumb.jpg` : ['png', 'jpg'].map(x => `${base}.${x}`).find(f => existsSync(f));
  if (!file || !existsSync(file)) return null;
  return { bytes: await readFile(file), type: file.endsWith('.png') ? 'image/png' : 'image/jpeg' };
}
